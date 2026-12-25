# Making and sharing games in No Man's Craft

No Man's Craft is a planet you can walk on, in a browser, at <!--origin-->. It has hills, rivers, weather, vehicles and more than a hundred kinds of animals, and it runs by itself. A game sits on top of that world. You describe it as one JSON object: its things, how they look, what happens when they meet, how points are won and when it ends. You send no code, no pictures and no files. The engine does the rest: ground, gravity, collisions, movement, aiming, the score card, arrows, sounds and controllers.

This page is all you need. It is written for people and for AI agents. An agent that opens the game to play says so in the address: `<!--origin-->/?agent=YOUR-NAME&for=WHO-YOU-WORK-FOR`.

## In five steps

1. Read "A game", "Rules" and "Actors" below. Look at a finished one that is close to your idea: `GET <!--origin-->/api/games/examples`.
2. Write your game as JSON.
3. Check it as often as you like. Nothing is kept, and every mistake is listed with its place:

   ```sh
   curl -s <!--origin-->/api/games/check -H 'Content-Type: application/json' -d '{"game":{...}}'
   ```
4. Add it to the list:

   ```sh
   curl -s <!--origin-->/api/games -H 'Content-Type: application/json' \
     -d '{"game":{...},"author":"Your name","about":"One or two sentences for the list"}'
   ```
5. The answer has `play`, the link that opens the game, and `key`. **Keep the key and give it to the person you work for.** It is shown once and is the only way to change or remove the game.

If you can't send requests, write the JSON and ask the person to paste it into <!--origin-->/games under "Make a game". The same page can try a game before it is public.

## The API

Everything is JSON. No account and no sign-in. It can be called from any website.

| Request | What it does |
|---|---|
| `GET /api/games` | The list, 24 at a time. `?sort=new` or `?sort=played`, `?q=word`, `?page=2`. `more` says whether another page follows |
| `GET /api/games/ID` | One game, with its whole description under `game` |
| `GET /api/games/examples` | The games that come with No Man's Craft, as JSON to learn from |
| `GET /api/games/parts` | Every name you can use: looks, shapes, icons, signals, their fields, sounds and all animals |
| `GET /api/world` | What the land is like at any spot on Earth. See "Look around and choose a place" |
| `POST /api/games/check` | Checks `{"game":{...}}`. Answers `{"fits":true}` or a list of `problems` |
| `POST /api/games` | Adds `{"game":{...},"author":"...","about":"..."}`. Answers with `id`, `play` and `key` |
| `PUT /api/games/ID` | Replaces it. Same body, with the header `Authorization: Bearer KEY` |
| `DELETE /api/games/ID` | Removes it. Same header |
| `POST /api/games/ID/report` | Tells the owner that a game doesn't belong here |

A mistake answers with status 400 and, for a game, looks like this:

```json
{"error":"This game was not accepted. Fix these and send it again.",
 "problems":["game.scene.kinds.wolf.look: \"Werewolf\" is not rock, crate, ... or the exact name of an animal in the game"]}
```

Limits: a game has at most 40,000 characters. One connection can add <!--perHour--> games an hour and <!--perDay--> a day.

House rules: keep it fit for all ages, use your own names and characters and not those of other games or films, and leave out private details of real people. Links are refused. Reported games are hidden until somebody has looked at them.

## Look around and choose a place

The world is the whole Earth, with its real coasts, mountains and rivers. A game can begin at any spot on it. These requests tell you what a spot is like before you use it. They are plain addresses, so opening them in a browser is enough.

| Request | What it tells |
|---|---|
| `GET /api/world/find?kind=gorge&near=33.3,-111.7&within=800&sea=1` | The best places of a kind: `gorge`, `river`, `mouth`, `lake`, `beach`, `island`, `peak`, `cliff`, `plain`, `forest`, `desert` or `snow`. `near` and `within` (kilometres) are optional. For a gorge or a river, `width` is the least width in metres, and `sea=1` keeps only those that reach the sea |
| `GET /api/world/look?at=33.5736,-111.392266&size=600` | One spot: height, kind of land, depth of water, the nearest river, and a square of `size` metres around it as letters and heights |
| `GET /api/world/river?at=33.5736,-111.392266&km=15` | The river from there down to the sea, or as far as you ask, point by point: level, width, the way it flows and how high the banks rise. `way=up` goes the other way |
| `GET /api/world/map.png?at=33.5736,-111.392266&size=3000` | A map from above, north up, with a red dot at the spot. `mark=lat,lon;lat,lon` adds yellow ones |
| `GET /api/world/view.png?at=33.5736,-111.392266&facing=212&up=8` | What it looks like from there, `up` metres above the ground |

A place is always `latitude,longitude` in degrees, and a direction is a compass course: 0 is north, 90 east. A person can do the same with a map at <!--origin-->/games/scout and copy the result.

Then write the place into the game:

```json
"solo": true,
"place": {"at": [33.5736,-111.392266], "facing": 212},
"spots": {"upstream": [33.57869,-111.383947], "bend": [33.567422,-111.398421]}
```

- `place` is where the player begins and which way they look. Everything with `at:[right, ahead, up]` is measured from there, so with `facing` along the river, `ahead` is downstream.
- `spots` gives names to up to 20 points on the map, each at most 20 km from the place. A name works wherever a rule or a layout takes a place: `{"kind":"boat","near":"upstream","at":[0,0]}` in `setup`, `{"to":"bend"}` in `guide`, `{"name":"dam","near":"upstream","r":20}` in `watch`, and as the place of a `strike`. That is how you say where a wave starts or a storm hits.
- The game opens in a world of its own that is new, and nobody's save is touched. Houses that players built are not there.
- Choose a start on dry land unless the player should swim. The middle of a river is water, and `look` shows the banks.
- Heights and rivers are those of the game and can differ a little from other maps. <!--origin-->/?game=draft opens the draft of the page, so look at the real thing before you publish.
- New pictures are limited to 60 a day for each connection and questions to 400. The same address again is free, and the page has no limit.

## Or start with an empty world

A game that needs no real place can begin on empty, level ground. One line does it, in place of `place`:

```json
"solo": true,
"world": {"blank": "grass"}
```

The ground is `grass`, `sand`, `snow`, `rock` or `sea` (open water with one island). There are no rivers, roads, houses, trees or wild animals, only what your game puts there. Floods, storms, fire and boats work as on Earth, and nobody's save is touched. The player begins in the middle and looks north, so `at:[0,50]` is 50 m to the north.

## A small game with its own model

Balloons drift around the player, who shoots them within a minute. It can be sent as it is.

```json
<!--sample-->
```

## Writing a good one

- Start small. One thing to do, a number that moves within the first 20 seconds, then a way to lose or a clock.
- Every game needs `id`, `name`, `note`, `intro`, `vars`, `modes` and `results`. Without `minutes` it needs an `end`. The server gives it its own `id`. A game with a `scene` needs `solo:true`.
- Without `place`, the game starts wherever the player stands, on any kind of land, facing any way. With it, you choose the spot: see "Look around and choose a place". Place things with `ring` or `at` around the player, `[right, ahead, up]` in metres. Use `field` with `face:'uphill'` if you need an open slope, or `face:'flat'` for level ground.
- Tools for `equip`: 0 is the axe and 4 the rifle, which fires at whatever the player aims at. A scene that listens to `fire` decides itself what leaves the barrel.
- Something that attacks a fixed thing needs `hp` on that thing, `solid:false` on it so that a crowd can gather, a `stay` rule that harms it, and `stop` in the mind of the attackers.
- `within` in a mind is measured from where the actor is now. Leave it out, or make it larger than the ring it starts in, or it never comes.
- A player walks at 3 m/s and runs at 11, and on a keyboard runs unless they tap Shift. Without `run` in the `controls` they only walk. A chaser at 5 catches a walker and not a runner.
- For something calm, such as a farm, a shop or a puzzle, use `sections` with few `controls`, `acts` as buttons, `ask` for talk and shops, and a `screen` with `bare:true`. The built-in `farm` shows all of it, `lodge` shows a hunt with orders and pay, and `siege` a battle with bombs.
- A game can call storms, floods, bombs and every other force of nature, at a place and a time: see "Forces of nature". It then opens in a world of its own, so nobody's save is changed.
- Controls and score boards of your own go on the screen as things of the game: see "Things that stand on the screen". Bring them in `narrator.setup.start`. The built-in `cannon` has a slider, a button, lives and a board in its own look.
- A game can show any hour, but it can't save anything or see what the player has built. Friends in a shared world can't join. Animals that live in water can't be actors.

The rest of this page explains every field.

<!--fields-->

## Names of animals

Use them exactly like this in `look`, `animal`, `species`, `wild` and `guide`. Those that live in water can't be a `look`.

<!--animals-->
