# Worlds

A world is a planet made from settings. It is the Earth's own engine with other maps, so mountains, rivers, ponds, caves, weather, trees, animals, tools and vehicles work there without code of their own. Players make one under **Start, Dev lab, World builder**. The ready-made ones are records in `presets` in `public/built-world.js`.

## A record

```js
{id:'islands', name:'Ten thousand islands', about:'Palms, beaches and open sea', kind:'world', is:'earth',
 world:{seed:12, land:.14, pieces:2.8, warmth:7, rain:1.3, tree:'palm', size:.7}}
```

`is` names the world it starts from, and `world` says only what differs. Leave out a setting and it is as on the Earth.

| Setting | From | To | The Earth | What it does |
| --- | --- | --- | --- | --- |
| `seed` | 0 | 999999 | | Which continents. The same seed gives the same planet everywhere |
| `size` | 0.1 | 1.5 | 1 | Diameter, next to the Earth |
| `gravity` | 0.1 | 2 | 1 | Pull at the ground, next to the Earth |
| `land` | 0.03 | 1 | 0.32 | Share of it that is land |
| `pieces` | 0.4 | 3 | 1 | A few big continents, or many small islands |
| `mountains` | 0 | 2 | 1 | From flat to twice as high |
| `warmth` | -35 | 35 | 0 | Degrees Celsius above or below the Earth. Moves snow, ice caps and the tree line |
| `rain` | 0 | 2 | 1 | From desert to dripping wet |
| `trees` | 0 | 2 | 1 | How thick forests are |
| `air` | 0.2 | 3 | 1 | How thick the air is, next to the Earth. Wind pushes harder in thick air and a fall is slower |
| `sea` | 0.8 | 1.4 | 1 | How heavy its water is, next to fresh water. Whatever floats rides higher in heavy water |
| `tree` | | | `mixed` | One kind for every forest: a name from `kinds` |
| `everywhere` | | | `false` | Trees also where they would not grow |

`planetMaker.clean(record)` makes any record safe: numbers are brought inside the table, unknown settings are dropped. A redwood world has pines until the engine knows redwoods (`treeOf`).

The sea and the air belong to the world and have no record of their own: how heavy they are stands here, how they flow comes from `alpine.flow`, how warm they are from the climate.

## In the database

A world is a record of kind `world` in a cast ([casts.md](casts.md)), with the fields above and nothing else. `is` may also name another world of the same cast, and then only the difference counts. `public/cast-check.js` refuses a setting it doesn't know or a number outside the table. `GET /api/casts/things?kind=world` lists them all, and `GET /api/casts/parts` gives the table as `worlds`.

A game plays on one with `world:{planet:'its id'}`, in the cast that the game names. Such a game opens on a fresh copy of the planet, and nothing of it is kept.

## Where a world lives

Its address says everything about the planet itself: `/?world=own&planet=<planetMaker.pack(record)>`. That link opens the same planet for anyone.

What somebody builds and collects there is kept in their browser, on a shelf apart from their own worlds: the database `Perigee.planets`, in the same form as `Perigee.worlds` (`public/world-vault.js`, `env.apart`). A page from before this never looks there, so no save changed. Each planet has one place on the shelf, named by its settings without its name (`planetMaker.idOf`). The World builder lists them and can forget one. Not kept: anything while the address names a `game`, and anything in a browser without a database. Not there yet: online saves and friends on a planet.

**Whatever is built stands on the land these settings give.** So the same settings must give the same land forever. `source/test-built-world.mjs` notices when they don't. A better shape needs a new setting whose `def` is the old land.

## From record to planet

1. `planetMaker.maps(record)` makes the maps the Earth is surveyed by, in about a second: coast, heights, rain, ground colour and sea floor.
2. `boot.js` gives the engine the rest with `blankLand(6)` and `worldRecipe(...)` (`source/planet-recipe.h`). The terrain, water and woods read that. `recipe::across` and `recipe::along` turn metres into map places for a planet of any size.
3. `scene.js` draws the globe and far ground from the same maps, `physics.js` takes radius and pull, `climate.js` the warmth.
4. `planetMaker.spot(maps)` finds dry, level, mild ground for the landing.

The picture in the World builder is `planetMaker.picture`, a small version of the same maps.

## Travel

Each planet is a page and stands on body 0 of its own sky. The other one is body 10 (`globalThis.neighbour`), so the trip from the Earth and the trip home are one piece of code. `voyage.js` changes the address at the far end. Only one built world hangs in the Earth's sky at a time.

## Add a setting

1. A row in `dials` with `lo`, `hi`, `def`, `name` and `note`. The slider, the check and the link follow. Its words go in `words` in `world-builder.js`.
2. Use it where the maps are made, if it is about the shape of land, or pass it on through `worldRecipe`. With its `def` the planet must be as it was before.
3. If it shows from space, use it in `colour` or the constants in `scene.js` too, so that the globe and the ground agree.
4. Its `def` must leave every kept planet as it is.
5. Add it to the table above and run `node source/test-built-world.mjs` and `node source/test-landform.mjs`. The second one shows that the Earth has not moved.
