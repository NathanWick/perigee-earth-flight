# Characters, objects and abilities as records

Read this before you add or change any character, animal, NPC, object, part or ability. An NPC is an object with something to decide. All of them are **records in the database**, not code. A new one shows up in the game without a build.

## Where things belong

| It is | It goes in | Never in |
| --- | --- | --- |
| A new character, creature, machine, prop or part | A record in a cast (this guide) | A new `.h` file, `if(name===...)`, a list in a script |
| How bold, hungry or fierce a kind is, whom it hunts | `nature`, `drives`, `group`, `hunts` of its record or its type | The decision code |
| What only one of them can do | `habits` in its record | A script for that one character |
| Something several can do | An ability record that they name | A copy in each record |
| A new word for abilities, such as a new effect | `public/cast-skills.js` and `feats` in `public/game-cast.js`, for everybody | One character's record |
| Goals, points, rounds, layouts | A game record: [games.md](games.md) | A character |
| Drawing, gaits, physics, collision, choosing by weight | The engine, once for all | A record |

Some built-in animals, people and Titans still live in code. They move over one at a time. Don't add to them: `source/test-one-offs.mjs` fails when a new one appears outside the known list in `source/known-one-offs.json`.

## The steps for whoever adds one

1. Look for a cast, a type or an ability that is already there: `GET /api/casts/things?type=dinosaur`, also by `category`, `group` and `kind`. Build on it.
2. Write the record. `GET /api/casts/parts` lists every type, group, trait, drive, ability, verb and body field with its limits. `public/casts/dinosaurs.json` is a full example.
3. `POST /api/casts/check` with `{"cast":{...}}`. It names every mistake and stores nothing. Fix them all.
4. `POST /api/casts` with `{"cast":{...},"author":"Your name"}`. Keep the key it returns: `PUT` and `DELETE /api/casts/ID` need it, as `Authorization: Bearer KEY`.
5. Open `/?cast=ID` and look at it in the world.

The same check (`public/cast-check.js`) runs on the server and again in the browser. A record that doesn't fit is refused. Never write to the tables around the API, because then nothing checks the record and the lookup columns go wrong.

A cast that ships with the game is a file in `public/casts/`, named in `ownCasts` in `worker/index.ts` and in `starters` in `public/cast-book.js`. The file is the original. The server copies it into the tables when it changes.

## A cast

`{name, about, things: [...]}`, at most 60 things and 400,000 characters. Many games can share one cast. A game names it with `cast: 'ID'`, and any of its kinds can then have a thing's id as its `look`. What the game says about the kind (`hp`, `mind`, `size`, …) wins.

## A thing

| Field | What it is |
| --- | --- |
| `id`, `name` | Required. The id is one word that starts with a small letter |
| `about` | One sentence for people and other agents. Always write it |
| `is` | The **type** it is one of. It inherits everything from there |
| `with` | **Packages** laid over the type, such as `["medicine","science"]`, below |
| `of` | The thing it is a **part** of. Nothing is inherited through this |
| `abstract` | `true` for a type that never stands in the world itself |
| `kind` | `creature`, `object`, `part`, `display`, `package`, `ability`, `place`, `world` or `change` |
| `type`, `categories` | What people look for: one word, and up to eight more. Always fill in at least one of them |
| `group` | One of thirteen broad groups, such as `grazer` or `hunter` |
| `hunts` | The groups it eats. Never a species |
| `body` or `model` | Its shape. A creature with a gait has a `body`, anything else a `model` |
| `size`, `kg`, `hp`, `speed`, `turn`, `hover`, `fixed` | Metres, kilograms, seconds |
| `lasts` | `true`: each of them is remembered from one play to the next, below |
| `effects` | How strongly it gives an effect and how strongly it gets one, below |
| `heat`, `degrees`, `mild` | Kilowatts it gives off, how warm it starts, between which degrees it is comfortable ([games.md](games.md), "Warmth") |
| `floats`, `keel`, `sail`, `motor`, `aboard`, `steer`, `holds`, `berths` | It floats as deep as its weight makes it, has parts that drive and hold it, has floors to walk on, can be steered, carries others. The same words as in a game ([games.md](games.md), "Boats, and whatever else floats") |
| `nature` | For each trait the range `[lowest, highest]`, 0 to 1. Every individual draws its own values. .5 changes nothing |
| `drives` | For each drive `{base, rise, hours}`, below |
| `feels`, `wants` | Shares and wishes of its own making, below |
| `abilities` | `{bite: true}`, or with settings `{bite: {damage: 12}}` |
| `habits` | Up to four of its own, in the words below |
| `voice` | Up to eight notes in hertz, 0 is a rest |
| `life` | How a kind lives in the wild, below. The engine's own animals are made of it |
| `lore` | What players learn about it, below. Every creature needs it |
| `wild` | The exact name of a built-in animal, which the engine then draws. Instead of a `body` |

### Packages: what several can have

```json
{"id":"medicine","name":"Medicine","kind":"package","type":"trade","about":"Knows how to treat wounds",
 "abilities":{"mend":{"amount":8}},"nature":{"social":[0.7,1]},"effects":{"damage":{"gives":0.5}}},
{"id":"science","name":"Science","kind":"package","type":"trade","about":"Can't leave anything unexamined",
 "drives":{"look":{"base":0.4}},"nature":{"curious":[0.8,1]}},
{"id":"villager","name":"Villager","is":"person","abstract":true,"about":"What all of them share","model":{"parts":[…]}},
{"id":"healer","name":"Healer","is":"villager","with":["medicine"]},
{"id":"scholar","name":"Scholar","is":"villager","with":["medicine","science"]}
```

- A record builds on one type (`is`) and takes up to six packages (`with`). They are laid over what it inherits in the order they are named, and what the record itself says wins. A type hands its packages down.
- A package has `hp`, `speed`, `turn`, `nature`, `drives`, `abilities`, `habits`, `voice`, `effects`, `feels` and `wants`, and nothing about shape. Its habits are added to those of the record. All abilities and habits together are at most 12.
- Its id is a tag of everybody who has it, so a rule can say `when:{who:'medicine'}`.
- While a game runs, `{change:'who',to:{learn:'medicine'}}` gives one of them the whole package and `forget` takes it away again. That works for anything, also for a rock, and the others of its kind stay as they are.
- Twenty of a kind are twenty individuals: each draws its nature from the ranges with the seed of the game.

### Giving and getting: `effects`

```json
{"id":"sentinel","name":"Sentinel","is":"machine","effects":{"damage":{"gives":2,"gets":0}}}
```

`gives` multiplies the damage it does and `gets` the damage done to it, each from 0 to 100 for damage. `false` is 0, `true` is 1, and what is left out is 1. So this sentinel hits twice as hard and nothing can hurt it, `{"gives":0}` is harmless and can be destroyed, and a thing that says nothing behaves as ever.

- At 0 no health is lost and no `hurt` is told. It still collides, is pushed, falls, trades and thinks. To let things pass through it, use `solid`, `passes` or `ghost` of a game's kind.
- Types hand it down one number at a time. A game's own kind may say it too and then wins, also one number at a time.
- A rule changes it for one of them: `{change:'who',to:{effects:{damage:{gets:0}}}}`. Conditions are such rules.
- For one of the built-in animals, a record of kind `change` says how blows and bites count, `{"wild":"Lion","effects":{"damage":{"gives":0}}}`. Falls, vehicles, floods and other animals act on wild ones as ever.
- What stands or drives in the world is changed the same way, with `thing` in place of `wild`: `{"id":"firmLamps","name":"Firm lamps","kind":"change","thing":"lampPost","effects":{"damage":{"gets":0}}}`. The names are `vehicle` (any that is driven), `titan`, the buildings `house` and `cabin`, and what stands on a street: `lampPost`, `trafficLight`, `hydrant`, `bench`, `stall`, `bin`, `planter`, `bush` and `car` for a parked one, and the single things of the towns and farms: `signboard`, `mailbox`, `fence`, `rack`, `scarecrow`, `hive`, `trough`, `lantern`, `well`, `boulder` and `hedge` (`fixtures` in `GET /api/casts/parts`). At 0 no tool, vehicle, blast or fall brings it down, a crater under it still does. It holds while the game runs, for all of the kind, and not in shared worlds.
- `"gravity":{"gets":0.2}` makes it fall slower, times its `weight` in a game, from -5 to 5: at 0 it drifts, below 0 it rises. Its `kg`, and so how hard it hits, stays. In the open world it acts on animals that were thrown or felled.
- `effects` in `GET /api/casts/parts` lists every effect there is.

### Which fields a record needs

Its `kind` says so (`forms` in `public/cast-check.js`). A `creature`, `object` or `part` needs a `body` or a `model`, its own or its type's, unless it is `abstract`. A `creature` also needs `lore`. An `ability` has no shape and needs `every` and `do`. A record without a shape is as valid as any other and never stands in the world by itself.

Room is kept for a `director`: a record without a shape that holds goals, waves and story, reacts to events and changes the game. Not built yet, and such a record is refused until it is. It will hold the `rules`, `narrator` and `sections` that games have today ([games.md](games.md)), checked by the same `public/game-check.js`, so there is never a second system for goals. Agreed for then: a director declares its own `vars`, and two that use one name for different things are refused. The game's own rules come first, then directors in the order listed. Only the game sets `minutes`, `controls` and `screen`, and it alone begins and ends. What happens while a game runs, such as the score, is never written into a record.

### Things that stand on the screen

A `display` is a joystick, a slider, a button, a meter, a board or a picture. It has `screen` instead of a shape, with the fields in [games.md](games.md), "Things that stand on the screen". Give it its form, size, colours and pictures, written in place. The numbers come from the game that uses it:

```json
{"id":"copperDial","name":"Copper dial","kind":"display","type":"meter",
 "about":"A round gauge for a steam engine",
 "screen":{"form":"meter","way":"round","size":18,"color":"#d98a4e","letters":"serif"}}
```

A game takes it with `{name:'Steam',look:'copperDial',screen:{value:'$steam',most:9}}`. One may build on another with `is`, and then says only what differs. Look for one that fits first: `GET /api/casts/things?kind=display`.

### What players learn about it

`about` is for people and agents who build. `lore` is for players: a card shows it when they first meet the creature, and the field guide shows it for the built-in animals. The server refuses a creature without it.

| Field | What to write | At most |
| --- | --- | --- |
| `group` | What it is, broad first: `Dinosaur, plated dinosaur family` | 60 |
| `latin` | Species or genus, for what exists or existed. Leave it out for a robot or a legend | 60 |
| `spot` | How to know it in the wild: horns, hooves, stripes. It must match the body you made | 160 |
| `lives` | Where, and when if it died out | 160 |
| `eats` | What it eats, or what it runs on | 160 |
| `special` | The one thing worth telling a friend | 160 |

Plain words and one or two short sentences each. It is inherited field by field, so a mare and a stallion only write what differs. Facts about real animals must be looked up, not guessed. If the game differs from life, say what is real, as the glowing reindeer does.

The built-in animals have their lore in `public/casts/mammals.json`, `birds.json`, `sealife.json`, `reptiles.json` and `insects.json`, one record each, with `wild` in place of a body until they move over. `source/test-lore.mjs` fails when an animal in the game has none. `public/lore.js` shows it: `lore.card(name)`, `lore.show(card)`.

### Types that inherit

`thing`, `animal`, `person` and `machine` are there already. A type states only what differs: `dinosaur` is an `animal`, `raptor` is a `dinosaur`. At most five of your own types stand above a thing. Later levels win field by field. Traits, drives and abilities are combined one by one, and `false` takes one away. A `model` is taken whole. A `body` is combined by its top fields, so a poodle can keep the dog's body and change its `coat`. All of this is worked out once, on loading, so depth costs nothing while playing.

### Deciding

There is one decision model for everybody. The weight of a drive is `base + (1 - base) * need ^ rise`, leaned by the individual's nature, and the heaviest wins. A starving one therefore goes near a hunter. `hours` says how long a need takes to fill up. In a game one such hour passes in a minute. Drives are `safety`, `water`, `food`, `shelter`, `defend`, `company`, `rest`, `look`, `play`, `mate`, `young` and `build`. In games, characters act on `safety`, `defend`, `food`, `company`, `rest`, `look` and `play` so far. `build` belongs to a family that lives at a place (below). The code is `public/cast-mind.js` for games and for families, and `source/minds.h` for the wild.

### Wants of its own: `feels` and `wants`

`drives` are the wishes everybody knows. Anything else that a character should weigh is data too, under any name you like:

```json
{"id":"lamplighter","name":"Lamplighter","is":"person",
 "feels":{"cold":{"hours":0.5,"start":0},"hope":0},
 "wants":{
  "warm":{"base":0.05,"rise":3,"for":{"cold":1},"against":{"danger":0.8},"go":{"seek":"fire","stop":2},"meets":["cold"]},
  "follow":{"rise":1,"for":{"hope":1},"go":{"seek":"lamp"}}}}
```

- `feels` names shares from 0 to 1. A number stays until a rule changes it. `{hours, start}` grows from `start` to full in that many hours, and an hour passes in a minute. A rule of the game changes one with `{feel:'who',what:'cold',by:0.2}`.
- `wants` names choices, at most 8. `for` says which shares speak for it and how much each counts, `against` which speak against it.
- Shares can be anything in `feels`, a need of its `drives` that has `hours` (`food`, `rest`, `look`), or one of these: `hurt`, `danger` (how near its hunter is), `crowded`, `alone`, `laden` (how full its hands or hold are), `cold` and `hot` (how far outside its `mild` degrees it is, thirty degrees count as all of it). A name that nobody feels counts as 0.
- Several shares never average. Each closes a part of what is left to 1, so one that is nearly full decides, however calm the others are. What speaks against a want loses its say as the need nears its limit: half thirsty, it stays away from the lion, at 99 percent it walks past it.
- `go` is one of `{seek:'tag'}`, `{flee:'tag'}`, `{go:'home'}` or `{stay:true}`, with `within`, `stop` in metres and `pace` up to 1. `meets` lists the shares that sink while it is there.
- The rule is `public/weighing.js`, the same for everybody.

### How a kind lives in the wild

`life` says what the engine needs to know about its own animals: where they stay, how many keep together, how they flee, what they find to eat, how fast they go, their antlers, calls and prints. `source/ecology.mjs` works out the engine's table from it. Every field may be left out, unless it says needed. A cast can carry a `life`, but in a game the actor goes by `speed`, `nature` and `drives` so far.

| Field | What it is |
| --- | --- |
| `reserve`, `home`, `roams` | Needed. The named reserve with some of them, where they sleep, metres they wander |
| `form`, `party` | Needed. How they keep together and `[fewest, most]` in a reserve. `solo` means `[1, 1]` |
| `diet`, `menu`, `active` | Diet and time of day are needed. The menu lists what it finds |
| `response`, `wary`, `trust` | Needed: `shy`, `curious` or `bold` to people. How far off it minds them, how readily it takes to one |
| `habitat`, `tracks` | Needed. One line each for the guide |
| `breathes` | Only for what lives in water: `air` or `water` |
| `walk`, `run` | Metres a second. Needed, unless it has `wings` and flies |
| `wings` | `style`, `low` and `high` in metres, `pace`, `loop`, seconds `aloft` and at `rest` |
| `escape`, `play`, `watch`, `team`, `fierce` | How it flees, and 0 to 1 for the others |
| `group`, `apart` | How many keep company in open country, and metres between two groups |
| `names`, `males`, `dimorphism`, `grow`, `horn`, `points`, `sack`, `udder` | Male, female and young: names, share, size, horns |
| `calls`, `foot`, `scat` | Voice, print and droppings |
| `quarry` | `[lightest, heaviest]` kilograms it catches, if the usual rule is wrong for it |
| `territorial`, `giant`, `pet`, `shelf` | It keeps others off, is one of the largest, is a dog or cat at home, stands on another shelf of the guide |

**Who eats whom** is never written down by species. A hunter takes everything of the groups in its `hunts` that is light enough: up to 1.3 times its own weight, or 8 times when it hunts as a pack, pride, coalition or colony, and nothing below a twentieth of its weight unless it is small itself. Another hunter must be much lighter. Land hunters take water animals only if their `diet` is `fish`. An animal without a `group` is hunted by nobody. So a new animal has its hunters and its prey the moment it has a group and a weight.

### Changing a built-in animal without a build

A record of kind `change` says what is different about one of the game's own animals. The real lions of the open world then live by it:

```json
{"id":"kindLion","name":"Kind lion","kind":"change","wild":"Lion",
 "life":{"run":15,"fierce":0.1,"quarry":[1,20]},"hunts":["bird"],"nature":{"bold":[0,0.2]}}
```

- It holds while the game with this cast runs, or after opening `/?cast=ID` when the cast has nothing but changes. Then everything is as before. It is never saved, and in a world shared with others it does nothing.
- It may have `group`, `hunts`, `kg`, `hp`, `nature`, `drives`, `life` and `effects`. What `steady` in `GET /api/casts/parts` lists stays as it is, such as homes and group sizes, because saves and drawings go by them.
- Everybody's prey is worked out again, so a lighter elephant gets new hunters. That takes about a millisecond, once.
- `public/animal-kinds.js` does it, with the same code that `source/ecology.mjs` and `source/natures.mjs` use for the build, and `source/given.h` takes the numbers in the engine. The page loads it only when a change is asked for.

**For everybody.** `/api/casts/everybody` holds one cast of such changes that every page reads when it starts, also in shared worlds. Reading is open. Writing needs the owner's key as `Authorization: Bearer KEY`, the secret `ANIMALS_KEY` ([cloudflare.md](cloudflare.md)).

1. Try the changes first as a draft, or as a cast of their own with `/?cast=ID`.
2. `GET /api/casts/everybody` gives what stands now, or `"cast":null`. Add to it: what you send replaces all of it.
3. `PUT /api/casts/everybody` with `{"cast":{"name":"Kinder lions","things":[…]}}`. It is checked and worked out on the server first, so a change that would leave a hunter without prey is refused.
4. Reload the game after half a minute and look.

`POST /api/casts/everybody/undo` goes back one version, `GET /api/casts/everybody/versions` lists the last 30, and `DELETE /api/casts/everybody` brings back the animals as they ship. All three need the key. `worker/everybody.js` does this.

To make a change part of the game itself, edit its record in `public/casts/`, run `node source/ecology.mjs` and `node source/natures.mjs`, and rebuild the engine with `sh source/forge.sh`. What several kinds share belongs in a type, as with `dog` and `cat` in `mammals.json`.

### Abilities and habits

Built in: `bite`, `defend`, `leap`, `lightning`, `ray`, `roar`, `call`, `heal`, `burst`. An ability of your own is a thing with `kind: 'ability'`:

```json
{"id":"tailSweep","name":"Tail sweep","kind":"ability",
 "settings":{"damage":{"lo":1,"hi":200,"def":20}},
 "every":2.4,"if":{"near":"hunter","within":1.6},
 "do":[{"harm":"@damage"},{"push":10}]}
```

- `every`: seconds between two uses, at least .3.
- `if`: `near` (`prey`, `hunter`, `friend`, `patient` for a friend who is hurt, `player`, `anyone`) with `within` and `beyond` in metres, `hurt` (health below this share), `chance`, `alone`.
- `do`, one to six of: `harm`, `push`, `leap` (m/s), `beam` (a colour, with `jagged` for lightning), `scare` and `gather` (seconds, with `around`), `heal` (itself), `mend` (whoever `near` found), `blast` (metres, with `damage`), `voice`, `learn` and `forget` (an ability or a package), `strike` (a force of nature by its name, with `power`, `life` and `ring`, how far off it may come) and `spawn` (a kind of the game it is in, with `count` 1 to 6). `strike` comes down on whoever `near` found, or on the character itself. A game with such a character opens in a world of its own.

A habit is the same without `settings`. None of this is run as code, and all skills together have a fixed amount of work for each look around, so a script can't freeze the game. A rule of a game can teach an ability with `{change:'who', to:{learn:'lightning'}}`. What was learnt is forgotten when the game ends, unless its kind `lasts`.

**Crafts** are abilities that work on land, water and wood: `swim` (`speed`, `sink`), `gnaw` (`pace`, centimetres of trunk in ten minutes), `carry` (`kg`, `slow`) and `place` (`seconds`). Any animal can have them, with its own numbers, under `abilities` like the others. They have no moment of their own (`every`, `do`): a drive such as `build` puts them to use. They are in `crafts` in `public/cast-skills.js`.

### Places and families

A `place` is where a family lives in the open world. It has no body and inherits nothing. `public/casts/beavers.json` is the example.

```json
{"id":"roseBrook","name":"Beaver Brook","kind":"place","type":"home","at":[3580,170],
 "land":{"brook":{"route":[[3490,-20],[3580,120],[3610,270]],"wide":6,"fall":0.012}},
 "family":[{"who":"beaverMale"},{"who":"beaverFemale"},{"who":"beaverMale","size":0.74}]}
```

- `at` and `route` are metres east and north of the village. The route runs from the spring to the mouth, 2 to 40 points. `wide` is 6 to 60 m, `fall` the drop for each metre.
- `family` is 1 to 8 creatures of the same cast. One that has a `build` drive also needs `gnaw`, `carry` and `place`.
- Nothing says where the dam goes or when it is built. The family looks along the stream for a narrow, slow and shallow stretch with trees close by, and builds whenever `build` weighs more than its other needs.
- A solo world gets the places of the casts that ship with the game, except where the player has built or dug. Rooms and `/world` have none.
- Before you ship a place, try it on both kinds of land with `source/test-colony.mjs`. A dam less than about 224 m below the spring holds no water.

### Shapes

A `model` is up to 24 simple solids, as in [games.md](games.md). `{"part":"egg","at":[0,0,1],"size":2}` puts in another thing's model, so a wheel or an egg is written once.

A `body` is a list of rows along the spine and the engine does the rest: skin, legs, gaits, eating and lying down. Metres, x forward, z up, feet on 0.

- `gait` (`hoof`, `paw`, `pace`, `lumber`, `hop`, `scurry`), `trunk` and `neck` rows `[x, z, half width, height above, height below]`
- `legs`: `hind`, and `fore` for four legs. `at` is the hip, `bones` the three lengths, `wide` five half widths
- `tail`, `head` with `skull` rows, `eyes`, `ears` and `nose`
- `coat`: `skin` (`fur`, `scales`, `feathers`, `smooth`), a colour and up to 16 `layers` of paint, plain or in `stripes`, `spots` or `mottle`
- `grow`: horns, plates, spikes, clubs and fans on the body, head or tail, at most 72 in all

See it from every side with `node source/fauna-sheet.mjs --body public/casts/dinosaurs.json#raptor`.

### Characters that stay

`lasts:true` on a creature or an object, or on a kind of a game, makes each of them somebody in particular. The third guard of the last time is the third guard of the next: with the nature it drew, the packages and abilities it learnt or lost, the kind it became, the side it is on and the effects a rule changed about it. Health, place and goods start afresh. Whoever died is somebody new.

It belongs to the game and to the player's world: `perigee.known` in the save, checked by `public/remember.js` like every other entry. It holds names and numbers only, and a name that is gone by then is passed over. A draft, a look at a cast and a game in a world of its own keep nobody.

It is written when the game ends or closes, and when the page is left in the middle of a game. A save gets the entry only once somebody who stays has played, so all other saves are as before. Build 480 was the first to read it and build 491 the first to write it, because older pages refuse a save with an entry they don't know.

## A world

`{id:'isles', name:'Wet isles', about:'…', kind:'world', is:'earth', world:{land:.1, rain:2, sea:1.2}}` is a planet. It has no body and stands in no scene. A game of the same cast plays on it with `world:{planet:'isles'}`. The settings and their limits: [worlds.md](worlds.md).

## The tables

`drizzle/0009_casts.sql`, written only by `worker/casts.js`.

| Table | One row for each | Found by index through |
| --- | --- | --- |
| `casts` | Cast: name, author, reports, key | id, newest |
| `cast_things` | Thing, with its full record in `data` | cast and id, `type`, `eco_group`, `kind`, `is_a` (type parent), `part_of` |
| `cast_categories` | Category of a thing | category, cast |
| `cast_uses` | Part or ability that a thing uses | whole, part |
| `cast_games` | Public game that uses a cast | game, cast |

`data` is the record as it was written. The other columns are copies for looking things up and hold the inherited values. `source/test-cast-tables.mjs` fails when a lookup reads a whole table, so a new question needs its index in the same change.

Tables are made on first use. A new one needs a numbered file in `drizzle/`, `IF NOT EXISTS`, its indexes, and a line in this guide. Changing a table that players' data is in needs Nathan's yes first.

## Tests

`node source/test-lore.mjs` (every creature tells players about itself), `node source/test-lives.mjs` (how the built-in animals live, who eats whom), `node source/test-changed-animals.mjs` (changing one while the game runs), `node source/test-casts.mjs` (checks, types, skills, minds, work limit), `node source/test-cast-tables.mjs` (tables, API, indexes) and `node source/test-one-offs.mjs` (nothing new outside the records). `node source/test-colony.mjs` runs every family that ships with the game for years, on both kinds of land.
