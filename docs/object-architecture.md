# Object architecture

The contract for everything in the engine. Read it before you add a kind of thing, a field, an ability or a rule of physics. It says how objects fit together; the guides it names say how to write each sort.

Nathan's goal: a small, fast core and a world made of objects that are data, so that each new game needs less new code than the last.

**Status words.** *Live* means it works and a test guards it. *Partly* names what is missing. *Planned* means that nothing in the game does it yet: don't write records or guides as if it did.

## The contract in ten lines

1. Everything is an object. A sort of thing is a **definition** (a record). One of them in the world is an **individual** with its own state.
2. What an object can do is a **capability**: written once, for everybody, and switched on by a field in the record.
3. Physics is code that knows no names. A record gives it numbers: weight, material, size, multipliers.
4. Giving an effect and getting it are two separate settings. Neither changes any other capability.
5. Inheritance is worked out once, when a record is loaded. Nothing walks a chain of types while the game runs.
6. A definition is never written to while playing. A change goes to the individual.
7. What passes from one to another says what is given, what arrives and what is lost.
8. Being inside, being attached, belonging to, being a sort of, being on a side and moving along with are six different relations.
9. Whatever rests costs nothing. Work grows with what is active, not with what exists.
10. Records hold numbers, words and lists. Never code. The server and the browser check them with the same file.

## Where an object lives

One contract doesn't mean one store. There are four, on purpose, because their numbers differ by a factor of thousands.

| Store | Holds | Individual state | Asked through |
| --- | --- | --- | --- |
| The engine, `source/*.h` | Trees, wild animals, rocks, water, buildings | Packed numbers, worked out from the address and the date | `m.*`, `things.*` |
| The page | Vehicles, people, Titans, loose items | One object each | `things.define` ([things.md](things.md)) |
| A running game or director, `public/game-cast.js` | Actors: up to 120 | `a`, with its definition in `a.def` | rules ([games.md](games.md)), `things` kind `actor` |
| Records, `cast_things` and games | Definitions only | None | `castCheck`, `gameCheck` ([casts.md](casts.md)) |

Don't add a fifth, and don't move a crowd out of the engine to make it look like the rest. An object joins by answering the calls below.

## Base object

*Live.* `public/things.js`. Every kind is one `things.define(kind, {...})` and fills in only what it has: `read` (name, place, weight, material, age, condition), `near` (outlines), `parts`, `home`, `mind`, `seats`, `take`, `fuel`, `loose` and so on. A thing without a call simply doesn't take part.

- An outline without `mass` can't be moved. One without `solid` stops nobody.
- Facts stay with their owner and are read when asked. Don't copy them, and don't save them twice.
- An individual keeps its identity (`things.who`) when it changes sides, learns something or turns into its next kind.

*Partly:* planets, the sea, the air and whole games answer through calls of their own (`localGravity`, `alpine.flow`, `games`), not through `things`.

## Capabilities

A capability is a field in a record, the check for that field, and one piece of code that acts on it.

**Registered in**, so look here before writing one:

| Sort | Table | Discover with |
| --- | --- | --- |
| Effects given and got | `list` in `public/effects.js` | `effects` in `GET /api/casts/parts` |
| Abilities (bite, heal, lightning) | `abilities` in `public/cast-skills.js` | `abilities` there |
| Crafts (swim, carry, gnaw) | `crafts` in the same file | `crafts` there |
| Shares and wants of its own | `weighing.check` in `public/weighing.js` | `feels`, `wants` in [casts.md](casts.md) |
| Drives and traits | `drives`, `traits` in `public/cast-check.js` | `drives`, `traits` there |
| Materials, tools, sorts of things | `public/kinds.js` | `things.materials` |
| Goods, recipes, yields | `public/makings.js` | `makings.sources` |
| Physical fields of a game's kind (`solid`, `weight`, `floats`, `grip`) | `def` in `public/game-check.js` | [games.md](games.md) |

**To add one:**

1. Search those tables. If a capability is there that lacks a number, add the setting to it.
2. Add a row with its limits and its usual value. The usual value must leave every existing record as it was.
3. Check it in the shared check, so that the server and the browser refuse the same things.
4. Act on it in one place, the one through which every such event already goes.
5. Add a test with three unrelated objects, one of which doesn't have it.
6. Add it to the guide in the same pull request.

**Needs of a capability** are checked with the record, not found out while playing. `aboard` needs a model, `berths` need `holds`, `build` needs `gnaw`, `carry` and `place`. Put such a rule beside the others (`vesselFits` in `game-check.js`) and say in the message what is missing.

## Inheritance and packages

*Live.* `is` names a type, up to five deep. `castCheck.complete` combines the chain once, on loading: later levels win field by field; `nature`, `drives`, `abilities`, `effects`, `lore` and `life` are combined one entry at a time. `of` says that it is a part of something and inherits nothing.

*Live.* An individual's own nature is drawn from the ranges of its type with the seed of the game (`castMind.born`), so the same seed gives the same twenty villagers.

*Live:* **packages.** `with:['science','medicine']` lays records of kind `package` over the type, in that order and before the record's own fields, worked out in the same place. A rule teaches one of them a whole package with `learn` and takes it back with `forget` ([casts.md](casts.md)). Don't build a second way to mix types.

*Partly:* a kind written inside a game has no `is`. It inherits only through a `look` from the game's cast.

## Changing one while the game runs

*Live*, for actors:

- `{change:'who',to:{team,hp,mind,kind,effects,learn,forget}}` in a rule, and `{all:'tag',to:{…}}` for a sort.
- `learn` and `forget` as words of an ability or habit.
- `urge` puts a wish above the others for a while.

What was changed belongs to the individual and ends with it. `kind` turns it into its next state and takes that kind's values. A built-in animal is changed by a record of kind `change`, for its whole kind.

*Planned:* giving a purse or a gait to an actor that was made without one (`mind` works, and a package brings wishes, abilities and a voice), and keeping what was learnt after a reload. The second changes saves, so ask Nathan first.

## Effects: giving and getting

*Live* for `gravity`, and for `damage`: in games and directors, for the player of a game and for blows and bites of the built-in animals. For vehicles, Titans, buildings and street things the page works it out in `things.hit`, `things.wear` and `things.harm`, from `effects` in the row of `kinds.js` or a record of kind `change`. *Planned* as rows of the same table for the others.

```json
{"id":"sentinel","name":"Sentinel","is":"machine","effects":{"damage":{"gives":2,"gets":0}}}
```

- `gives` is what its blows are multiplied by and `gets` what blows on it are multiplied by, each 0 to 100. Every effect names its limits and the ways that something acts on in `list`: gravity can only be got so far. `false` is 0, `true` is 1. Left out means 1.
- What arrives is `points * gives of the one * gets of the other`. At 0 nothing arrives: no health is lost and no `hurt` is told. The contact itself still happens, pushes, and is told as `touch`.
- An effect never switches anything else off. Something that gets no damage still collides, falls, burns fuel, trades and thinks. To let things pass through it, use `solid`, `passes` or `ghost`.
- **Conditions** are rules, not a second language in the field: `{on:'stay',when:{who:'player',what:'shrine'},do:[{change:'who',to:{effects:{damage:{gets:0}}}}]}`.
- Whoever has no source, such as a fall or the clock, gives 1. A shot or a shard is a thing of its own and gives what its own kind says, not what the one who shot it says.
- Values are resolved when a definition is loaded. Objects that say nothing all share one frozen default, so they cost no memory and no search.

Which way each effect goes today, and the words that already do it:

| Effect | Gives | Gets | State |
| --- | --- | --- | --- |
| Damage | `effects.damage.gives` | `effects.damage.gets` | Live |
| Gravity | Planets only, by mass (`localGravity`). Everything asks `gravityHere()`, which also holds what a game made of it | `weight` of a game's kind, -2 to 5, times `effects.gravity.gets`, -5 to 5, which one of them can change. Neither touches `kg` and collisions | Live for actors, vehicles, felled and thrown animals, trees, timber, Titans in the air, floats, rounds and bombs |
| Contact | Always told | `solid`, `fixed`, `passes`, `ghost` | Live for actors |
| Wind and currents | `flow::at`, `forces` | `grip`, weight | Live ([things.md](things.md), "Flows") |
| Water carrying it | Any water | `floats`, `keel`, `sail`, `motor`; `sealed` in the specs of vehicles and loose parts | Live. `buoyancy` in `public/bodies.js` works out from mass and volume how deep a raft, a car, a jet ski, a ship or a tyre lies. Moving in water is still two loops, `afloat.step` for hulls and `immerse` for what tumbles |
| Heat and fire | `heat.power`, or `degrees` of its own, times `effects.heat.gives`. Real fires | `effects.heat.gets`, `turns`, `mild` | Live for the things of games (`public/warmth.js`). Fire spreads by `burns` of a material. *Planned:* the same for the ground, snow and ponds beside a fire |
| Goods | `has`, `makes` | `room` | Live, through `makings.deal` |
| Being noticed | `sight` | What a mind may `seek` or `flee` | Partly |

Keep the words that exist. When one of these gets a direction that it lacks, it becomes a row in `public/effects.js`, and the old word goes on meaning the same.

## Relations and frames

| Relation | Word | Means |
| --- | --- | --- |
| Is a sort of | `is` | Inherits the definition |
| Is made with | `of`, `model.parts[].part`, `things.parts` | Physically part of it |
| Is held or inside | `holder`, `held`, `holds`, `berths` | Goes along, and is let go when the holder ends |
| Belongs to | `by`, `purse`, `home` | Credit, goods, where it returns to |
| Is on the side of | `team`, `tags`, `group` | Who is a friend, who is prey |
| Moves in the frame of | `rest` (`public/frames.js`): `{of, at, turn, level}`. Engine: `source/frames.h`, used by `adrift.h` and `metro.h` | Its place is worked out from another's |

Never use one for another. A stolen crate changes `holder`, not `team`. A sailor on deck is in the ship's frame and doesn't belong to it.

*Live:* one rule in `public/frames.js`, "this sits on or in that, so it moves with it". Read and written by players on a deck, whoever steers, animals and cargo aboard, what a hand or a back carries, things on the screen, and anything loose that comes to lie on something with floors (`aboard`). The carrier may be a ship, a cart, a lift or a creature, and may be carried itself. `frames.rest` ties, `frames.follow` places, `frames.lie` and `frames.take` are for what lies there loosely, `frames.free` lets go and keeps the speed. Don't work out a place from another's place and axes anywhere else in new code.

Cars and trucks carry by it too: `buggy.carriers()` describes each as a carrier with a place, axes and `top(forward, right)`, the height of its bed, bonnet or roof. Anything else outside a game that should carry does the same and joins `carriers` in `around` (games.js). Seats on vehicles, ships and Titans are places in the same frames.

Whole buildings that were carried off follow it in the engine: `source/frames.h` holds the lookup by place, the step into the body's own frame and the questions for a floor and a roof, once for houses made of members (`adrift.h`) and for buildings and things of the city (`metro.h`). They keep a shift without a turn, because the beam holds them upright. The frame is worked out once per building. Measured on 30 houses: 0.87 microseconds a question, before and after.

Loose things of the open world ride on a vehicle as well. Stones, food and tools (`ride` in field-items.js) use `frames.under(carriers, place)`, the carrier under a place, and `frames.lug`, one moment of a loose thing on it: it goes along, slides when the vehicle brakes or turns harder than it grips, stops at a cab and leaves over the edge. Logs keep their own solver (timber-physics.js) and ask `frames.pace` how fast the bed moves under them. A thing that is thrown lands on a bed as on any floor (cargo.js). What rides is saved by its place in the world, as before, and is found on the vehicle again.

## Exchanges

Choose the narrowest one. All of them say who gives, who gets, how much, how much fits, and what is lost.

| What passes | Use |
| --- | --- |
| Goods, coins, wages, meals, theft, fuel: anything counted or agreed | `makings.deal(row, who, what)`. Whole or not at all, unless `part` or `fine` |
| One flowing amount, thousands of times | `matter.pass`, `matter::pass` in the engine |
| A blow against a body or a material | `things.harm`, `things.wear`, and `harm` in `game-cast.js` |
| Momentum | `physicalBodies.impulse`, contacts of `game-cast.js` |
| Water, wind | `flood.h`, `runoff.h`, `flows.h`. Never through a deal |

Damage is not a deal. Health that is lost doesn't arrive anywhere, and a blow must stay a few multiplications. If a blow should feed the one who strikes, that is a rule with a `deal` or `heal` beside it.

## Deciding

*Live.* A mind is optional. A thing with `drives` or a `mind` weighs what it wants, anything else is never asked. One rule everywhere: `base + (1 - base) * need ^ rise`, leaned by the individual's nature. An outside wish goes in through `urges.add` or `urge` with a rank.

*Live.* One rule, `public/weighing.js`, for people, pets, cars, Titans, beavers and characters of games. `source/drives.h` is the same rule for the engine's wild animals. Don't add a third, and don't give a kind a function of its own to think with.

*Live for records:* inputs are open (`feels` and `wants`, [casts.md](casts.md)). Characters may choose differently because of it: that is the point (Nathan, 2026-12-26). *Not yet:* the engine's wild animals and the page's own people take wishes from outside through `urges`, not shares with new names.

- An input is a name and a share from 0 to 1: hunger, fear, distance, or something that only one game knows, such as how full a hold is. Nothing in the rule knows the names.
- Each of the character's possible choices says which inputs speak for it and against it. The rule makes one priority of them, and the strongest choice wins.
- Urgency climbs steeply near the limit. At 99 percent thirst an animal walks past what it fears. A plain average would water that down with ten calm inputs, so shares join as `1 - (1 - a)(1 - b)…`, and what speaks against a want loses its say as the need nears 1.

A better mind later replaces the choice between the same options. It gets the needs and the options and returns one of them, and may answer late. Nothing else about the object changes.

## Performance

1. Resolve on load, on creation or on change. A step reads plain numbers.
2. No `JSON`, `Object.entries`, database, chain of types or string building in a step.
3. The usual case costs nothing: a shared default instead of an object for each, and a test for a number instead of a search for a name.
4. Whoever is settled sleeps (`asleep`, `settled`) and is woken by a touch, a push, wind or water.
5. Keep the participant set that the job already has. Damage has contacts and blasts, so it needs no list of its own. Build a list, a mask or a packed array only when a measurement shows that the search costs more than keeping it up.
6. A search for neighbours goes through the sorted line of `contacts`, an index of the engine or a fixed budget (`castSkills.runner`). Never everybody against everybody in each step.
7. Measure before and after with a crowd that uses the capability and one that doesn't. `node source/bench-effects.mjs` does it for effects. More than noise for those who don't use it is a fault.
8. What is far away or changes slowly is worked out less often and in larger amounts, for example once in 4 seconds, and the total stays right. What is even with its surroundings costs nothing.
9. What needs a second thread gets a copy or a handover, never shared changes to one object.

## Records, saves and older pages

- `data` in `cast_things` is the record as it was written. The other columns are for looking up and can be made again. A new optional field needs no new table.
- An older page refuses a record with a field it doesn't know. So a field goes live in the check first, and records that ship with the game use it after.
- Actors of games are never saved. What the world keeps is edits, and those belong to forge, garden and the rest.
- Ask Nathan before you change what a save, an account or a table holds. Entries are only added. Old numbers never change their meaning.
- A definition may change under a world that was saved. Save the id and the state of an individual, never a copy of its definition.

## For coding agents

**Before you write code**, answer these in the pull request:

1. Which row of which table above is nearest to what was asked? Why is it not enough?
2. Could a pebble, a person and a ship all have it? If not, what physical number tells them apart?
3. What does it give, what does it get, and what is lost?
4. What does it cost somebody who doesn't have it?

**Don't:**

- compare a name, a species number or a place to decide what something can do
- take health, move goods or apply gravity outside the shared functions
- write a list of targets into a tool, or of immune kinds into a weapon
- add a field to one record's script, or a second format for records
- turn something off by removing its weight, its health or its shape
- call something live in a guide before a test shows it

`source/test-one-offs.mjs` fails on a new species in code, a new script that thinks for one character, a new file that takes health by itself and a new file with 9.8 written into it. The known ones are in `source/known-one-offs.json`. That list only gets shorter.

## Roadmap

Every step must leave old saves, games and speeds as they were. Steps 1 to 10 are built; what 6 has left is under "Relations and frames".

| # | Step | Why now | Risk |
| --- | --- | --- | --- |
| 1 | `effects.damage` | Smallest whole path from record to rule | Low |
| 2 | One gravity: every mover asks `gravityHere()`. Then `effects.gravity.gets` for what the page moves | Thrown animals, fishing lines and Titans fall as on Earth everywhere | Low |
| 3 | Packages (`with`), worked out in `castCheck.complete` | Villagers with a trade, without a type for each mix | Low. Format grows |
| 4 | One `weigh` for page and games, with open inputs | One place that decides, for needs nobody has thought of yet | Medium. Characters choose differently, as intended |
| 5 | `effects.damage` for vehicles, Titans and street things, through their row in `kinds.js` | Same field everywhere | Low |
| 6 | One frame for decks, carried buildings, held things and the screen | Anything on or in anything | High: a fault shakes the picture. Move one at a time and delete the old code each time |
| 7 | Floating: one calculation from mass and buoyancy for boats, vehicles and loose parts. Keel, sail and motor are parts with numbers of their own | No typed-in draft, no second solver | Medium. Today's cars may handle a little differently in water |
| 8 | Warmth as a quantity that is given and got | Fires that warm, ice that melts beside them | Medium. Far or slow things take large steps, even ones none |
| 9 | Records of kind `world` in casts, with their own sea and air | One format for the World builder's planets and for games on them, below | Built. Planets are kept on a shelf apart from the saves |
| 10 | What an individual has learnt or become, kept over a reload (`lasts`, `public/remember.js`) | Lasting characters | Built and read. Writing starts in a later release, so that no older page refuses a save |

**Worlds**, as agreed with the World builder: `{id, name, about, kind:'world', is:'earth', world:{…}}`. It says only what differs from the world it builds on. Every setting is one number or word from one table with `{lo, hi, def, name, note}`, which the check, the sliders and the engine all read. *Live:* a kind in `castCheck`, and a game plays on one with `world:{planet:'id'}`. Its sea and its air are properties of it (`sea`, `air`): everything that floats, blows about or falls reads them through `buoyancy` and `airDensity`. How to keep and add them: [worlds.md](worlds.md).
