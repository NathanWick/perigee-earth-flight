# Things: the one base object

Nathan's rule: a rock, an animal, a person, a tree, a vehicle and a Titan are the same kind of object, and a kind only adds what it needs. `public/things.js` is that object. A new kind is one `things.define(kind, {...})`, and everything below then works for it.

| Call | What it answers | Who has it now |
| --- | --- | --- |
| `read(o)` | Facts: name, place, age or birth, weight, material, condition | animal, person, tree, rock, vehicle, titan, item |
| `near(x, y, r)` | Outlines that can be touched: one upright column, a `hull` for a vehicle or a `bone` for one limb, with `mass` and `push` | animal, person, vehicle, titan, limb, ship, item |
| `solid` | Its outlines stand in the way of all who walk | vehicle, titan, limb, ship, item |
| `parts(o)` | The objects it is made of | vehicle, titan |
| `mind(o)` | What it wants, with weights | animal, person |
| `hosts()` | Ones to climb on that have no outline in `near`: a column, plus `reach`, how far away one can start | dragon |
| `seats(o, rider)` | Its places to sit, `{name, at, yaw}`, where they are right now. None once it is gone. | vehicle, tree, solid; anything with an outline gets one on top |

- `things.around(x, y, r, skip)` lists everything touchable nearby, whatever it is, and `things.standing(x, y, r)` everything that keeps its place: trees, stumps, rocks, ore, posts, loose items. `things.sweep(a, b, r)` finds the first outline a ball meets between two places.
- `things.who(o)` tells one member of a kind from another for as long as it exists, and `things.again(kind, who, x, y, r)` finds it once more near its last place. Markers follow whatever moves this way (`public/waymarks.js`).
- `things.mass(kind, o)` is the only place that knows a weight. Do not estimate one from a size elsewhere.
- The facts are read from their owner when asked. Do not store them here, and do not add them to a save.
- Thousands of animals and trees stay in the engine and answer through this file.
- `things.met(striker, who, o, facts)` tells games of a contact that physics has settled. Call it once where a new kind of mover settles its contacts.
- `things.strike(o, nx, ny, speed, kg)` lets something loose hit an outline. Both share the blow by weight, and a hard one knocks a person or an animal down through `trail.knock`. Loose vehicle parts use it. Vehicles use the same two limits in traffic.js.
- `push` needs no mind. Return how far the thing really moved.
- `public/mounts.js` does the mounting for every kind and knows none of them. It uses the `s.climb` slot, so everything that waits for free hands already waits. A kind with `hosts` answers Y / E when nothing else does. The rest is on the quick wheel, under Mount. Nothing is saved: after a reload the player falls from where they sat.
- `lens` in a seat is how far above it a driving camera stands (`mounts.camera`, `mounts.lens`).
- An animal is ridden, not sat on: a kind answers `beast(o)` with `{id,type,scale,name,home}` and mounts.js hands it to `companions.ride`. The city's dragon is one. `home` is its place `{x,y,z,a,out}`: it keeps its size, `out(true)` empties the place while anybody in the room rides it, and it flies back by itself once its rider is off. Nothing of that is saved.
- A Titan still lowers its hand for you to walk onto (`o.palm` in giants.js); from there you can walk over its arm to its head. From anywhere on it, or near its feet, Y takes its reins. A kind whose reins have `perch()` keeps whoever lets go standing on it.
- Mount means drive for a kind with `reins(o)`: it returns `{steer(dt,input), strike(kind), call(), off(), lens(p,third,eye)}`, and mounts.js passes on the stick, the look and the buttons. Third person starts by itself, the camera belongs to the kind. A kind without `reins` still carries a passenger.
- A host can say `far:true` (named, but out of reach), `on:true` (the player stands on it already) and `ask:{label,do}`, a second thing it does when asked (F, or up on the pad). `mounts.show` and the prompt in trail.js do the rest.
- Wild and tame animals are still ridden through `companions.ride`, which steers them. Check with `node source/test-mounts.mjs`.

## Pointing at things

Do not write an aim check for a kind. `public/aiming.js` decides what the player means, for every object and every hand tool, and knows no kinds.

- The owner lists what is in reach, each with its outline (`hull`, `bone`, `ball` or a column) and a `key`, and calls `aiming.pick(question, aiming.line(), list)`. The answer carries `aim`: `cost`, `d`, `miss`, `range`, `f` and `sure`.
- Order: a hit under the crosshair, the nearest first. Then a miss of about four degrees, or the ground just in front of something with a `foot`. Then, only for things that give `facing`, whatever the player faces, such as a door.
- What was meant within the last half second may be missed by 1.6 times as much and wins a close call. It never beats a clean hit. `question` keeps these memories apart.
- `aim.cost` is one scale for everything, so two answers can be compared: the lower one is meant.
- `sure` is false when the thing is only faced. A tool that changes something by itself, such as the automatic switch of tools, should wait for `sure`.
- The rifle is exact and asks `solidRay`. Building places wood by its own finer rules, and asks only for the cost.
- Test: `source/test-aiming.mjs`. Tests that load camp.js, buggy.js, field-items.js, cargo.js or another file that picks also load aiming.js.

## Held from afar

`things.loose(line, far)` lists whatever somebody very strong could lift along a line of sight, of every kind, for `public/lodestone.js` (the gravity beam) or anything else that moves things without touching them. A kind joins in with one `loose(line, far)` that returns rows:

- `key`, `name`, `kg` and an outline as in "Pointing at things". `things.beside(line, far, x, y, z, r)` tells whether it is near the line at all.
- What is tall or has many limbs gives the outline that was aimed at and says where the rest is: `mid` `[x, y, z, r]` is the middle of the whole thing and how far it reaches, `low` how far its underside is below that. `limit` lets something big be meant from farther away than `far`, and `open` skips the test for a free way.
- `hold()` wakes it and returns its body, or nothing when it will not come: `{kind, alive(), at(), velocity(), push([x, y, z]), pull(), meets}`. `push` adds metres per second, `pull` is the fall it feels, `meets` says that its own physics already strikes people, animals and walls, and `blows` that it deals every blow by itself.
- The owner keeps the body, its fall, its contacts and what is saved. The beam only pushes. Never move or save a thing anywhere else.
- Lifting changes no save format. A rooted tree is felled at its foot and its stump cleared, by the edits an axe makes, before it leaves the ground (`uproot` in camp.js). People and animals are off their feet, hang limp, get up 2 seconds after they land, and a fall of about 7 metres hurts them (`loose` in trail.js; pets are spared). A Titan is one rigid body while it is up, and walks back to its way from where it came down; Umbra and the worm drift back to their own path (`lift` and `drift` in giants.js).
- A house, a barn or a town building lifts whole (`loose` in collapse.js, `source/adrift.h`). Its members stay where they were built and the building keeps one `shift`; whoever asks about a place asks it in the building's own frame, so walls, doors, furniture and cuts go along. While it is held nobody can touch it. Set down, it is solid again and what grew there lies flat. On a slope it gets posts under its low side (`stilts`). Coming down at more than 13 m/s makes a heap of it. Edits go by where it was built.
- A building of Juniper City and a thing on its streets work the same way (`Load` in `source/metro.h`, `source/metro-load.h`, `hauls` in metro.js): the items keep the places they were built at, the load has one shift, and floor, ceiling, picture and shadow are all asked in its own frame. A building takes its porch along, its garden stays. On a slope it gets a stone footing. The larger it is, the harder it may come down; hurled it breaks at 9 m/s. At most 128 loads in a world (`m.loadRoom()`), and 64 buildings of single members. Lifts don't run in a building that was carried off. `houseLift`, `houseMove`, `houseSet`, `houseRest` and `houseInfo` take both sorts by number; city numbers start at 1 << 20, street things at 1 << 21 (`thingLift`).
- A lamp, a bench, a fence or a beehive of a town or farm is a building of its own kind (`building` from 3 on in kinds.js, with a `thick`), put up with `single(kind, ...)` in townland.js or farmland.js. It can be lifted, cut down and undone like a house. `fittingRay` finds it by its very members, so what stands behind a fence can still be meant. Fires pass it by.
- Where something was put down is one edit, `[id, x, y, [thing, dx, dy, dz], 238]`: the square metre it was built on, 1 for a thing of a street or 0 for a building, and how far away it stands in millimetres (`forge.put`, `carryTo` in `source/adrift-view.h`). The last one counts, undo goes back one step, and the laser's undo takes them in turn with what it removed. Before the journal is laid again `movesHome` sends everything home that nobody holds. Rooms have none of it.
- Nothing grows on land under a building that was put down (`built` in `source/history.h`), and what stood there is back once it has left. `source/plots.h` finds what stands at a point.
- Something wide says how high it must be on its way (`above` in its body), so it goes over the roofs between here and there.
- A bush is pulled out whole (`pullUp` in field-items.js, `Pulled` in `source/stand.h`) and is a loose item from then on, with its kind, size and looks. Without a graphics card it is drawn by the same function as the wild one: `lowly` or `stately` in understory.h, or `rooms::shrub` for a garden. A new kind of plant needs only a site in `brushNear`.
- Animals of the zoo, the farms and the towns, and the city's dragon, live by the clock alone. `away` in companions.js holds those that somebody took out: they fall, lie a moment and walk back. Whatever is shown with `push(r, -3)` from an object of its own can be lifted without more code.
- Whoever has legs in a running game is `tossed` (game-cast.js) while off the ground and doesn't think or walk until it lies still.
- What players built is one body with everything that is joined to it or touches it (`cluster` in camp.js, up to 600 pieces, `sections` in timber-physics.js). It lands on its lowest courses, and its posts go as deep into the ground as they stood before (`roots`). Each joined group is saved by the same single edit as a tipped wall. Rafts fall back into the water or onto land (`fall` in rafts.js).
- A crop of the farms comes out whole and leaves the gap that picking leaves (`loose` in farmland.js). It goes into the backpack of whoever walks up to it within a minute.
- A boat of a game is an actor like any other (`loose` in games.js); water has no hold on it while it is up (afloat.js). The parked ship and the drop pod move by the `altitude` they also have while they come down alone (`shipLoose` in universe.js), and land by themselves when let go.
- Snowmen, presents and candy canes (`loose` in holidays.js) lie where they fell until the next visit; the engine draws a lifted one every frame (`festiveLift`). Not lifted yet: the zoo's shelters and pens.
- Now: people, animals and fish (trail.js), zoo and farm animals and the dragon (companions.js), bushes, Titans (giants.js), rooted trees, logs, planks and small free builds and felled trees (camp.js), vehicles and parked cars (buggy.js), loose vehicle parts (pieces.js), stones, rocks, items and dead animals (field-items.js), shop goods (cargo.js), balls and other game pieces (games.js). In shared worlds what is not shared yet stays out of the list.
- Tests: `node source/test-lodestone.mjs`, `test-houses.mjs`, `test-city-loads.mjs`, `test-moved-stays.mjs`.

## What things are and what they are made of

`public/kinds.js` is the one list. `materials` holds weight, whether it burns, its noise and how it ages. `list` holds one row for each kind: a tree, a bench, a parked car, a stick to pick up. No code may ask for a name or compare a number: read the row (`kinds.street[t.what]`, `kinds.loose[o.kind]`, `kinds.list.bench`).

- A new street thing is one row with the next `street` number and a drawing in `source/metro.h` that starts with `Mark mark(ItsName)`. Falling, breaking, ageing, noises, vehicles and tools follow from the row. Numbers never change, because saves and the engine know them.
- `tool` is the one made for a kind. `breaks` says how it comes down, and `wreck` in metro.h draws that.
- Run `node source/kinds.mjs` after a change. It writes `source/kinds.h` for the engine, so rebuild the wasm too.
- Animals are records ([casts.md](casts.md)), and `source/ecology.mjs` works out their numbers. `bodyRows` there gives each kind of body its `family`, its `build` (where a hit lands) and whether it flies (`fly`: free or short). `hp`, `bite`, `tame` and `pace` sit beside it. All are read from `lifeProfiles`. Whether one swims is `habitatType==='aquatic'`.
- How fast it goes is a row in `gaitRows` of the same file: its walk and its run in metres a second, from real animals. `source/gaits.h` gives every single one its own pace within that, by age and build. A kind without a row does not pass the check, unless it flies (`wingRows`).
- Check with `node source/test-kinds.mjs`.

## Elbow room

Nobody on foot stands inside somebody else. That is a property of everyone, so don't write a check for one character or one game.

- `public/elbow-room.js` is the rule for whoever the page moves: residents, city walkers, friends who come along, and the people and animals of every game. `part(list, dt, step)` moves those who overlap apart. Whoever walks goes round whoever stands, the light make way for the heavy, and with a wall behind one the other goes.
- `clear(...)` finds a free place side by side for somebody who appears where another one stands. `waits(who, left)` lets someone who wants to stop near a place stand still once it is taken by others.
- Wild animals have the same rule in `neighbours` (`source/minds.h`), herds in `herd.js` and pets in `companions.js`. Birds in the air and fish in the water are left out there.
- City walkers beyond 120 m are placed by their day alone. `walk` in `routines.js` gives each one a line of their own on the pavement and a place of their own to wait for the light.
- Test: `node source/test-elbow-room.mjs`.

## Solid shapes

Do not write a collision rule for a kind. List its shapes, and every mover meets them.

- A shape is a post, a leaning post (`bone`, may be thicker at one end) or a box (`hull`). A mouse has one, a tree has its trunk, a Titan has about twenty, one for every limb.
- `source/solids.h` asks for whoever walks: the player (`solidSlide`), animals and people (`solidStep`), and anything about to be put down (`solidHit`). Trees, stumps, rocks, ore, builds and the dead are listed there by the part of the engine that owns them.
- `public/bodies.js` asks for whatever the page moves: vehicles, logs, loose wheels, the camera (`touch` for a vehicle, `point` for a ball). It measures the same distances. `node source/test-solids.mjs` compares the two.
- An outline with `overhead` hangs over people who can stand below it. `things.roof(x, y, z)` is its underside: jumps, standing up, personal flight and walking uphill stop there, and the walking camera stays on the same side. The parked ship is the first (`shipOutlines` in universe.js): boxes for the hull and wings, bones for the legs. Worlds without the chart meet the same outlines through `shipBlock`. Check with `node source/test-ship-under.mjs`.
- `things.place` hands the engine every outline of the kinds marked `solid`, once a frame. Animals and people are not marked: walkers step round each other by themselves.
- `solidRay` in the same file asks for a straight line: how far it gets before something that stays put stops it. Rounds, looks (`sees` in trail.js) and the sight use it. The page adds the ground and whoever can be hurt. Check with `node source/test-solid-lines.mjs`.
- Leaves are soft. They never stop anybody. They don't slow a walker either (since build 405). `softAt` says how deep somebody stands in any bush, wild, in a bed or by a city house.
- One rule for all: a step is refused only when it goes deeper. Whoever is inside something can walk out.
- Give an outline its `mass`. Without one it cannot be moved. Give it a `velocity` when it moves by itself, as a Titan's foot does.
- A part that comes off takes its shapes along. `pieces.launch(parent, {bones, density})` turns any list of bones into a free body with its own weight, and `pieces.solids` lists it for everybody until the session ends. A Titan's ruined arm does this. The engine draws it with the code that drew it on the shoulder: `giantLies` says how the old body would be turned if it had fallen along.
- The limbs of the Titans come from one joint table in `source/titan-forms.h`, read by the drawing and by `titanBones`. A new guardian is one more row.

## Flows

A solid stops you, a flow carries you. A tornado, a haboob, a hurricane, a blast, a river, a flood, an avalanche and a mudslide are flows. Each says one thing: which way it goes at a place, and how fast. `source/flows.h` does the rest, as one flow meeting one body. Nothing counts drops or grains.

- `alpine.flow(x, y, z, {tall, mass, grip})` returns the air, the water, how much of the body is under water, and `go`, the speed at which it is carried. Without a `grip` it takes a speed `u, v` and `dt` and gives the change of speed instead, for things that fly or roll by themselves. It returns nothing where all is still.
- A body needs only its weight. A light one is carried, a heavy one stands, and `grip` is how well it holds on: about .6 on foot, .05 when afloat or in the air.
- A new storm adds its wind in `flow::at`, with its density. New moving water shows up in `runoff::current`. Everybody then feels it.
- The everyday wind is not a flow: it moves leaves, rain, smoke and rounds, but nobody's feet. Ask `breeze.at(q, x, y, z)` for it ("One wind" in HANDOFF.md).
- Animals ask `flow::drift` in the engine, the rest ask `alpine.flow`. It is the same function.
- Storms blow about two and a half times slower than real ones, so their air counts six times as dense (`bite`).
- A tsunami has a current too, taken from the water it moves (`surge::stream`). `runoff::current` adds it for things that are carried (`drift`), and leaves the everyday river as it was.
- A thing with a hull that is lifted, leans and runs aground is `public/afloat.js`: one body, up to nine points of water under it, no counting of drops. It asks for a `sea(x, y)` that gives level, depth, current and bed. Any mover can use it, a game's things already do ([games.md](games.md), "Boats, and whatever else floats").
- Whatever has rooms is walked in by `public/decks.js`, which reads its floors and walls from its solids in its own frame. A kind offers such a host with `hull`, `wet:true` (it can be boarded from the water) and `steers:true`.
- `node source/test-flows.mjs` checks weight, edges, rivers, swimming and frame rate.

## Damage: one rule

A blow has an edge and a force. The material it lands on lets some of it through, and a thing holds for its thickness. No tool has a list of targets, and no kind counts blows.

- `things.hit(tool, scale)` makes a blow from a row in `kinds.tools`: `edge` (cut, point, slash, round, blunt, heat) and `force` in points. A hundred points is the health of a person.
- `kinds.materials` holds `tough`, the points one centimetre takes, and `gives`, the share that gets through for each edge. An edge that is not named gets through whole. An axe does half as much to steel as to wood.
- `thick` in a row of `kinds.list` is how many centimetres have to give way. A tree counts five for each stroke of `cutResistance`, a city building five for each blow of the pickaxe, a built log its real diameter.
- `things.reach(from, dir, length, skip)` finds the first thing on a line, of any kind, and `things.land(hit, blow)` strikes it. A kind joins in with two calls: `meets(from, dir, length)` returns the nearest of its own as `{d, name, material}`, and `take(hit, blow, quiet)` does what follows.
- A hand tool first does what it is made for, chosen by `aiming.js`: the axe cuts and joins wood, the pickaxe digs. When there is nothing of that sort, whatever is right under the crosshair takes the blow. A round lands on whatever stopped it.
- `things.wear(key, blow, material, thick)` remembers how worn a thing is that has no record of its own. It is gone after a reload and in no save. Trees keep their marks and creatures their health, as before.
- A house of the village, a town or a farm is one thing in `source/heaps.h`: blows add up, and at the end `forge.raze` turns it into a pile (edit 236, saved, undone with the laser). `m.houseUnder(x, y)` says which one stands there. A world keeps up to `m.houseRoom()` more.
- Check with `node source/test-damage.mjs` and `node source/test-any-tool.mjs`.

## Fire, craters and blast wind

What a material does in a fire is `burns` in `kinds.materials`. No fire, bomb or crater knows a kind by name.

- `public/wildfire.js` is the only fire that spreads. For each patch of ground it asks the engine for trees, grass and beds, and `things.fuel(x, y, half)` for everything else. A kind joins in with `fuel(x, y, half)`, a list of `{key, name, material, x, y, z, h, time}` with `time` in seconds, and `burn(o)`, which takes the thing away and returns the id of the edit. `home: true` marks a house.
- One fire takes at most three houses and forty other things (`homesEach`, `thingsEach`), so a spark never eats a town. What a player built out of single logs stops it, as before.
- A burnt house is the same entry in the world as a broken one (edit 236) and a burnt bush or bench the same as a cleared one (237). That it burnt shows because the fire also scorched the ground there (48): a pile on scorched ground is drawn charred.
- The torch asks `things.light(from, dir, length)`, the first thing on a line if it burns, and lights the fire above there.
- A crater calls `things.impact(x, y, r, token, live)` and the front of an explosion `things.gust()`. A kind that has to follow gives an `impact` or a `gust`. `live` is false while a world loads.
- Check with `node source/test-burning.mjs`.

## How fast creatures go

Every kind has a natural walk and run, and one card changes both for any of them: God mode, World, Speeds (`public/creature-speeds.js`).

- Animals: `gaitRows`, above. `wildRules.speed(kind, factor)` makes the whole kind do everything that many times faster; a game may set `pace` in its rules for all kinds.
- Titans that walk: `run` in their row of `public/titan-kinds.js`, times the walk they share. Titans that don't walk offer `hurry(o, by)` in their mover.
- Anything else that moves gets a place on the card with one `creatureSpeeds.add({...})`; the file says what it takes.
- The factors belong to the player on this computer. They change no world and no room, where everybody has to see the same steps. Run `node source/test-creature-speeds.mjs`.

## When time goes faster

Everything alive follows one clock, `public/living-clock.js`: the player's own time plus a lead that only grows. The player walks, aims and reloads by `s.time`; animals, people, pets and Titans live by `livingClock.now()`, which is also `liveWorld.now()` and the engine's clock.

| Clock speed | Creatures | The player |
| --- | --- | --- |
| Held, 0.5 and 1 | Normal speed | In the world |
| 2 and 4 | Really move that much faster | Seen, followed and hit as ever |
| Above 4 | 4 times as fast | Out of the world (`livingClock.away`): nobody notices or hurts them, a Titan on the hunt gives up |

- Time above 4 is owed and paid at once when the clock slows down: the engine (`source/away.h`) and the Titans' routes put everybody where they would be. A jump such as one hour ahead does the same. A week at most, and nothing for a player who rides somebody.
- A shared world goes up to 4 times. The server keeps the lead beside the clock (`worker/session.js`), so everyone's Titans take the same step.
- New code that moves something alive takes its time from `livingClock.now()`, or `livingClock.at(p.time)` while drawing, never from `s.time`. A new danger asks `livingClock.away` before it harms the player.
- Run `node source/test-living-clock.mjs`.

## Titans that don't walk

`public/titan-kinds.js` lists the Titans. The first four walk and `giants.js` moves them. Any other is a row with a `mover` in a file of its own, and gets its health, shots, name, ruby, shared events, rider and place on the wild map from `giants.js`. The file says what a mover may offer, from `whereabouts` to `reins`.

- Where it is follows from the clock and the shared events alone. `test-titan-worm.mjs` and `test-titan-wings.mjs` check that two players and one who joins late see the same.
- It is drawn in a header of its own (`source/titan-worm.h`, `source/titan-wings.h`) from the 96 numbers in `o.shape`. With the surface shader a corner's color is its place on the skin, and the row brings the colors as GLSL in `paint` and `skin`.
- `reins` may return `words` for its buttons, and `flies: true` when it goes up and down: then A and B, Space and C, or Up and Down arrive as `input.lift`.
- Wrap the file in a function. In a bare block its functions would replace the page's own.

## What things turn into

`public/makings.js` is the game's list of goods, yields and recipes. The code that fells a tree or breaks a rock only says what happened, and this list says what the player has afterwards.

- `goods`: everything a pack can hold, its price, and which kinds of digging turn it up as a lucky find. The names are in saved packs. Only goods with a `lies` number can wait on the ground, since each of those has its own drawing in the engine. Others go straight into the pack.
- `ground`: what one dig of each material gives.
- `becomes`: what a kind of `kinds.js` turns into, by what was done to it: `tree:{felled:{log:{per:3,least:3}}}` is one log for every 3 m and never fewer than 3. A thing of the street that is `cleared` away pays by its own row. Without a row it gives nothing.
- `recipes`, `builds`, `campfire`: what can be made, and what it `needs`. Any mix of goods is a price, and cancelling gives all of it back. The place of a row in `builds` is saved in every world, so only add at the end.
- `sources(good)`: every way to come by a good, read from those lists. The pinned recipe (`public/recipe-pin.js`) asks it, so a new good, yield or recipe can be pinned and leads somewhere without another word. A new kind of thing worth looking for needs a row in `sought` and a line in `fieldSurvey` in field-guide.js, which does the searching. Goods kept elsewhere may offer `kept.near()`, the nearest place, or `near(type)` in `harvest.join`.
- `cook: true`: goods that can be cooked and eaten at a campfire, under Backpack › Catch. `mark` is the second colour of their picture.
- `join(name, row)`: goods that somebody else keeps. A harvest stays in the garden's basket and the farms' own, with their own saves, and joins with `kept: {count, take, add, room}`. It can then be sold, bought and asked for by a recipe (`needs: {Wheat: 2}`) like the rest. The next thing with a store of its own joins the same way.
- `deal(row, who, what, times)`: the one rule for anything that changes hands. A holder is anything with `count`, `take`, `add` and `room`, and `holder(has, room)` makes a plain one. `lost` says what of it goes nowhere, `every` how long one exchange takes, and a `fine` row is for what flows instead of being counted. See docs/games.md, "Who gives what to whom".
- `bindings`: two loose things tied together on a table.

In `camp.js`, `gain` and `lose` are the only ways goods come and go, `affords` and `pay` handle a price, and `collect` pays for an edit once and lets undo take it back. `source/test-makings.mjs` holds today's numbers still.

## Grades and wear of tools

`makings.care` lists the grades (standard, copper, iron, diamond) and the tools that have them. A grade has a `pace`, a `force`, how many blows it `lasts`, what it `costs`, what it takes to `mend`, and the `colour` of its metal. A tool joins with one row in `tools`, or shares another's with `like`, as the longsword does with the sword. Its upgrades and its repair then appear in Crafting by themselves.

- `public/tool-care.js` holds the rest. The code of a tool asks `toolCare.pace(tool)` for its speed and `toolCare.force(tool)` for its blow, and calls `toolCare.use(tool)` once for each blow that lands. A miss wears nothing.
- A tool works as well as new until it is 75% worn, then slows down to 55%. It never breaks.
- Dev mode has the standard tools, and those never wear: `toolCare.standard()`. The switch is Standard tools in Dev lab. Until somebody uses it, it follows Unlimited materials, which holds in solo worlds only. On the owner's linked computer it is on everywhere.
- Saved in the pack as `goods.kit`, `{pick:{grade:'iron',worn:120}}`. Pages from before build 400 keep it untouched.
- `public/tools.js` colours the metal and adds the wear on the player's own tools. The engine's simpler drawing, for computers without graphics acceleration, shows the plain tool, and the badge and the guide still name the grade and the wear. Friends see the plain tool too.
- Check with `node source/test-tool-care.mjs`.

## Things that are placed

A thing somebody put somewhere is a row in one list, and whoever needs it asks the list. Never type a place into a second file.

- **Trees.** `plantings` in `source/earth.cpp` holds the ones planted one by one, `farmland`, towns and the zoo hand theirs to `groundsTree`, streets come from `source/metro.h`, and the wild ones follow from their address. `woodland::every(x, y, reach, test)` goes through all of them. The axe, fire, landing, collisions, storms and nests ask it, so a new kind of forest needs one line there and one in the drawing (`collect` in `source/stand.h`).
- **Doors.** `source/doors.h` holds every door that opens, in any building and any direction. In a town, `f.door(...)` in townland.js hangs one; inside a building of `commons.h` it is `groundsDoor`. It is then drawn, solid, heard and opened by the hand, and people can knock it open. `commons` leaves a door out when its way is blocked, so `node source/test-doors.mjs` counts them.
- **Crops.** `cropList` in `public/crops.js` has one row for each crop: roots, looks, words, and which field of a farm it grows in. Only add at the end, because the number is saved. The first 24 are in the old part of a garden's save and later ones in its `more` part, so older pages still read it. `harvest.join({count, take})` makes any store of food part of the Harvest dial.
- **Cars at the curb.** `m.metroCar(x, y)` gives the place, kind and color of a parked one. Getting in clears its place in the street and makes it an ordinary vehicle. The cleared place is a normal edit 237 whose id starts with `ca50ffca`, so undo leaves it alone.
- Test: `test-crops.mjs`, `test-doors.mjs`, `test-street-cars.mjs`, `test-houses.mjs`, `test-stand.mjs`.

## What belongs to this game

The engine runs without any of these. Another game leaves a list empty or brings its own.

- `public/jobs.js`: who hands out jobs, what they say, what a job pays, and the jobs. A job names its `task` (fetch, hunt, watch or survey) and trail.js carries it out. The place of a job in the list is saved and shared in co-op, so only add at the end.
- `public/holidays.js`: what hangs where in the village, as rows of lights, garlands, wreaths, canes, parcels and snowmen. `source/christmas.h` draws the pieces and knows no place. A new piece is a new number in `order` and in `square()`.
- `public/characters.js`, `game-list.js`, `makings.js`, `kinds.js` and `crops.js`: people, games, goods and recipes, kinds of things, crops.
- Still in the engine's own language: the buildings of Pinecrest (`source/pinecrest.h`). Their boards are saved by number, so they can only move without changing a single one.
- Check with `node source/test-holidays.mjs` and `node source/test-rangers.mjs`.

## Parts that matter

`things.bodies` holds one plan for each build of body: person, beast, bird, vehicle, titan, worm, umbra. A plan is a list of parts. Each part says how tough it is, how much of a blow the whole feels, and what the whole loses without it.

| Field | Meaning |
| --- | --- |
| `tough` | Share of the whole's health that ruins this part alone |
| `counts` | How much of a blow there the whole feels |
| `move`, `work`, `sense` | What the whole loses as the part gets worse. For a vehicle `move` is grip |
| `lame` | Extra loss of movement once the part is ruined |
| `ends` | Without it the whole stops: a body dies, a vehicle no longer drives |

- `things.harm(plan, condition, part, blow, max)` is the only place where a part takes damage. The part's `material`, flesh if it names none, says how much of the blow gets through. It returns `{name, lost, broke, ends}`.
- How strongly a kind gives and gets damage is `effects` in its record ([casts.md](casts.md)). For vehicles, Titans, buildings and street things `things.hit(tool, scale, from)`, `things.wear(…, kind)` and `things.harm(…, kind)` do that by themselves. Elsewhere multiply the force of a blow by `effects.passes('damage', giver, receiver)` before it goes in, and leave `things.harm` out when that is 0. The settings of a built-in animal are in `lifeProfiles[type].effects`, if it has any.
- `things.able(plan, condition)` gives what is left of moving, working and sensing, 0 to 1. Slower walking, weaker bites, wider misses and less grip all read it.
- The owner keeps `condition`, a list with one number for each part. `things.whole(plan)` starts one.
- Which part a line meets first is the owner's job, because it knows the pose: `trail.regionHit`, `buggy.aimed`, `m.scopePart`.
- A new kind of body is one more plan. Run `node source/test-parts.mjs`.

People and self-driving cars of the city live by the clock until something touches them: see [routines.md](routines.md).

Still to move over: benches and lamps of the cartoon towns (they are parts of buildings there), buildings and tools (facts) and people's own list of wishes. Run `node source/test-things.mjs`.
