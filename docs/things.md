# Things: the one base object

Nathan's rule: a rock, an animal, a person, a tree, a vehicle and a Titan are the same kind of object, and a kind only adds what it needs. `public/things.js` is that object. A new kind is one `things.define(kind, {...})`, and everything below then works for it.

| Call | What it answers | Who has it now |
| --- | --- | --- |
| `read(o)` | Facts: name, place, age or birth, weight, material, condition | animal, person, tree, rock, vehicle, titan, item |
| `near(in)` | Outlines that can be touched: one upright column with `push` | animal, person, vehicle |
| `parts(o)` | The objects it is made of | vehicle, titan |
| `mind(o)` | What it wants, with weights | animal, person |

- `things.around(near)` lists everything touchable nearby, whatever it is. Logs, self-driving vehicles and parked vehicles use it. Test the outline first and the exact shape only for what is left. An object too big for one column, such as a Titan, should answer with one column for each limb.
- `things.mass(kind, o)` is the only place that knows a weight. Do not estimate one from a size elsewhere.
- The facts are read from their owner when asked. Do not store them here, and do not add them to a save.
- Thousands of animals and trees stay in the engine and answer through this file.
- `things.strike(o, nx, ny, speed, kg)` lets something loose hit an outline. Both share the blow by weight, and a hard one knocks a person or an animal down through `trail.knock`. Loose vehicle parts use it. Vehicles use the same two limits in traffic.js.
- `push` needs no mind. Return how far the thing really moved.

## Parts that matter

`things.bodies` holds one plan for each build of body: person, beast, bird, vehicle, titan. A plan is a list of parts. Each part says how tough it is, how much of a blow the whole feels, and what the whole loses without it.

| Field | Meaning |
| --- | --- |
| `tough` | Share of the whole's health that ruins this part alone |
| `counts` | How much of a blow there the whole feels |
| `move`, `work`, `sense` | What the whole loses as the part gets worse. For a vehicle `move` is grip |
| `lame` | Extra loss of movement once the part is ruined |
| `ends` | Without it the whole stops: a body dies, a vehicle no longer drives |

- `things.harm(plan, condition, part, points, max)` is the only place where a part takes damage. It returns `{name, lost, broke, ends}`.
- `things.able(plan, condition)` gives what is left of moving, working and sensing, 0 to 1. Slower walking, weaker bites, wider misses and less grip all read it.
- The owner keeps `condition`, a list with one number for each part. `things.whole(plan)` starts one.
- Which part a line meets first is the owner's job, because it knows the pose: `trail.regionHit`, `buggy.aimed`, `m.scopePart`.
- A new kind of body is one more plan. Run `node source/test-parts.mjs`.

People and self-driving cars of the city live by the clock until something touches them: see [routines.md](routines.md).

Still to move over: buildings and tools (facts), boulders and loose parts at rest (outlines), and people's own list of wishes. Run `node source/test-things.mjs`.
