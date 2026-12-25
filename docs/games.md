# Making games

The world runs by itself. A game sits on top of it. It may put its own things into the world, says what happens when they meet, and keeps count. A game is a list of data. Making one needs no code unless it needs something that no game has needed before. Then add the smallest general ability to the shared files, never one for a single game.

| File | Job | May it change the world? |
|---|---|---|
| `public/signals.js` | The world reports plain facts: an animal was killed, 5 m were walked. It never knows who listens. | It only reports |
| `public/game-cast.js` | `createCast` moves a game's own actors and reports what happens to them. Knows nothing about scores. | Only its own actors, which leave with the game |
| `public/games.js` | `gameRun` plays the rules of one game. `games` connects it to the clock, the card, the screen and the Games dial. | No |
| `public/game-list.js` | Every game, as data. | `wild` sets how many animals there are while it runs, `charisma` how they take to the player |

With no game running, nobody listens, facts are not even worked out and no timer runs. Never put points, timers or goals in physics, animal, vehicle or terrain code. If a game needs to know something new, add a signal.

## A game

Add an entry to `gameList`. It appears in the Games dial by itself. This one is complete:

```js
{id:'dash',name:'Distance dash',note:'10 points for every 100 m',icon:'dash',
 intro:'Every 100 m scores 10. Flying does not count',
 vars:{score:0,hundreds:0,minutes:2},
 modes:[{id:'two',name:'2 minutes',note:'On foot, riding or driving',set:{minutes:2}}],
 minutes:'$minutes',
 show:[['Score','{score}'],['Distance','{hundreds}00 m']],
 rules:[{on:'travel',when:{by:['foot','animal','vehicle']},every:{metres:100},add:{score:10,hundreds:1}}],
 results:[{title:'Time is up',tone:'good',text:'Score {score}'}]}
```

- `vars`: the numbers the game keeps, with their starting values. `score` is the one shown as best today.
- `modes`: the choices in the dial. `set` replaces starting values. Every game needs at least one.
- `minutes`: the time limit. Leave it out for no limit, and then give the game an `end`.
- `show`: labels and texts on the card. `equip` (optional) is a tool number to hand over at the start. `solo:true` keeps it out of co-op.
- `charisma` (optional): how animals take to the player while the game runs. Everyone starts with 1: most animals don't mind them. A hunt sets 0, so animals keep away and run. Above 1 even shy kinds come close.
- `end`: a list of conditions. The game ends when one is true.
- `results`: the first row whose `if` is true is shown. The last row has no `if`. `tone` is `good` or `bad`.

### Rules

A rule waits `on` one signal. Rules are tried from the top and the first that fits answers. `more:true` lets the rules below look as well.

- `when` tests the reported fact, `if` tests the game's own numbers. A test is a value, a list of allowed values, or limits: `{min,max}` include the limit, `{above,below}` do not.
- `add`, `set` and `max` change numbers. An amount is a number, the name of a field in the fact (`'points'`), or so much per unit (`{points:10,mass:.2}`).
- `every:{metres:100}` collects a field and applies the rule once for each full 100. The rest carries over.
- `say` is shown on the card. `{name}` is a field or a number of the game, `{gain}` is the change in score and `{left}` the time left.
- `'$name'` reads one of the game's numbers wherever a number is expected.

- `wait:.24` lets a rule answer only so often, in seconds. `sound:440` plays a short note.
- `do` is a list of things to do to actors. See below.
- `on` may be a list of signals.

A mode may have its own `rules`, `show`, `end` and `results`. They come on top of the game's. That is how Rival camps is two games in one place: only the rows that say what counts differ.

- `time:5` puts seconds on the clock, `{time}` in `say` shows how many.

### Showing the way, and making it lively

These are fields of a game or of one mode. All are optional.

```js
guide:[{to:['Red deer','Elk'],when:{sex:'male',points:{min:2}},say:'Buck'}],
chain:{seconds:45,most:3},
medals:[150,500,1000],
nudge:{after:50,say:['The arrow points to the nearest buck']}
```

**`guide`** is the arrow, drawn by `public/way-arrow.js`, which anything else that leads somewhere uses too. `to` names kinds, tags, named places or the exact name of wild animals that the narrator brought. The nearest one that fits `when` gets an arrow with a distance, beside the middle of the picture while it is out of view and over the thing itself once it is in view. It stays with one until another is clearly nearer. Rows are tried from the top and the first that finds something is shown. `more:true` lets the rows below be shown as well. `if` tests the game's numbers, so the way can change as the game goes on: `{to:'camp',when:{friendly:true,room:false}}` leads home once the player can carry no more. `count` shows several, `within` limits how far away they may be, `near` measures from a named place, `close` hides the arrow that near (5 m). `edge:true` is a small arrow without words, only for what is out of view: a warning. `tone:'bad'` is red. A mode's rows come before the game's.

**`chain`**: points that follow each other within `seconds` count double, then three times, up to `most`. A loss or a rule with `tone:'bad'` ends it. Don't use it where the score counts something, such as wolves.

**`medals`** are one to three scores for bronze, silver and gold. The card shows the next one. **`nudge`** says one of its sentences when nothing was scored or said for `after` seconds.

The rest needs no field. Points rise from the place where they were won, `at` in the fact. Whatever the player hits answers with a mark at the crosshair, a flash and a short shake of the controller. Something that touches the player under a rule with `tone:'bad'` turns the edge of the picture red, with an arc on the side it came from. The last five seconds can be heard.

Games hold only data, so one can be saved, sent or edited later. The test checks that.

## Actors: a game's own things

A game with a `scene` brings actors. Give it `solo:true`, because friends in a shared world can't see them. An actor that a rule makes can do everything that one placed at the start can.

```js
scene:{
 player:{holds:3,tags:['collector']},
 kinds:{
  big:{name:'Boulder',tags:['rock'],look:'rock',r:3,kg:800,hp:2,bounce:1},
  mid:{name:'Rock',tags:['rock'],look:'rock',r:1.9,kg:400,hp:1,bounce:1},
  bolt:{name:'Bolt',look:'bolt',r:.35,kg:2,life:1.4,damage:1,passes:['player','bolt']}},
 bounds:{radius:58,low:2.4,high:26,edge:'turn'},
 tally:{rocks:'rock'},
 rules:[
  {on:'fire',wait:.24,do:[{spawn:'bolt',at:'here',aim:'ray',speed:120,keep:['credit']}]},
  {on:'touch',when:{who:'bolt',what:'rock'},do:[{harm:'what',by:'damage'},{remove:'who'}]},
  {on:'ended',when:{who:'big'},do:[{spawn:'mid',count:2,at:'who',spread:1.9,speed:3,keep:['motion']}]}]}
```

**Kinds.** `r` is the radius it touches with, `size` the size it is drawn at. `look` is `rock`, `crate`, `bolt`, `drone`, `camp`, or one of three small aliens, `bell`, `walker` and `lantern` (shapes in `source/pieces.h`), or the exact name of any land animal or bird in `public/wild.js`, such as `Grey wolf`. An animal gets its own size, weight and gait, walks round trees, rocks and houses, and lies down for a while when it loses its last `hp`. It belongs to the game: it is not one of the wild ones and never joins them. `tags` are groups that rules can name. `hp`, `damage`, `worth`, `kg`, `bounce`, `spin` and `life` (seconds) are what they say. `weight:1` falls, 0 drifts. `hover` floats that high above the ground. `fixed` never moves. `solid:false` notices others without blocking them. `carried:true` can be picked up and `holds` says how many it can carry. `team` is its side. `passes` lists tags it never meets. `mark` shows a name and distance over it.

**Minds.** `mind` is a list of wishes. The first that has a goal wins: `{seek:'food'}`, `{flee:'player'}`, `{go:'home',if:'full'}` (or `carrying`, `room`). `stop` is how close it comes, `within` limits how far it sees, `speed` how fast it goes, and `pull` only bends its path a little.

**Neighbours.** Three more wishes make ranks march, and nobody writes their path:

```js
mind:[{turn:'back',step:2.5},{match:'glim',within:6.5},{go:'on',speed:'$pace'}]
```

`go:'on'` keeps a course, the one it started with. `turn:'back'` reverses it at the side of the field, after `step` metres nearer to the player. `match` takes over what the neighbour with the latest news does, a moment later (`after`, .05 s). So one at the edge turns, the one beside it follows, and so on down the row. If the outer files fall, the rest go farther before they turn. A group that is cut off marches on its own. Glim march is built from this.

**Placing.** See the narrator below. `scene.place` is the older way to write its `start` rows and still works.

**What actors report.**

| Signal | When |
|---|---|
| `touch` | Two begin to touch. Also carries `speed`, `push` (momentum passed on, kg m/s), `at` and `n` |
| `stay` | They still touch, twice a second |
| `hurt`, `ended` | Lost health, or came to its end, once. `why` is `harm`, `time` or `removed` |
| `taken`, `dropped`, `delivered` | A thing changed hands |
| `dealt`, `refused` | A `deal` went through, or not. `value` is its name. `gave` and `got` say in words what `who` gave and got, `coins` what `who` gained. `why` is `short`, `full` or `nothing`, and `good` names what was missing or did not fit |
| `edge` | One reached the edge of the narrator's field |
| `landed` | A kind with `breaks:true` met the ground or a solid |
| `fire` | The trigger, with the rifle in hand. While a game listens, the game decides what leaves the barrel |
| `reached` | The player came to a place that the narrator found, once. `value` is its name |
| `placed`, `ready` | The narrator brought something, or finished a layout |
| `beat` | Time itself: `{on:'beat',every:{seconds:20}}` |

Physics reports `touch` too: `who:'vehicle'` or `who:'part'` (a loose wheel or door) against anything solid, with the same `speed`, `push` and `kg`. So `{on:'touch',when:{who:'vehicle',what:'drone',speed:{min:4}}}` works as written. `things.met` is the one place that tells it.

`who` did it, `what` it was done to. Both match a kind or a tag. A touch fits whichever way round the rule names the two. Also there: `friendly` (same team), `team`, `otherTeam`, `by` (who gets the credit), `damage`, `worth`, `free` (`what` can be picked up), `room` (`who` can carry more), `carrying`. A round from the real rifle is `who:'round'`, with `scene.round` as its damage. The sword is `who:'blade'`, with `scene.blade`.

**What a rule can do.** `{spawn:'mid',count,at,spread,speed,keep,after}`, `{harm:'what',by}`, `{remove:'who'}`, `{take:'what'}`, `{drop:'who'}`, `{deliver:'who'}`, `{push:'what',by}`, `{setup:'rack',after}`, `{change:'who',to:{team,hp,mind}}`. `at` is `who`, `what`, `here`, `home`, `player` or a named place. `keep` hands on `motion`, `team` and `credit`. `aim` is `ray`, `player` or `near` (straight at the player's end of the field). `any:'raider'` lets one of a crowd do it.

**What is taken care of.** Contacts settle before rules hear of them. Something that ends, ends once, so two hits in one moment give one reward. One thing has one carrier. Fast things are followed over their whole step. Nothing vanishes with its carrier. Pieces of a split keep the motion of the whole. One rule makes at most 12 actors, a scene holds 120 (`most`), and children of children stop after 6 generations: `games.cast.stats.refused` counts what was held back. `games.trace` lists the latest events with their cause, the rules that answered and the points, so any score can be followed back to its first event.

## Who gives what to whom

A sale, a wage, a meal, a theft and a full tank are one thing: two meet, each gives something, each gets something, and something may be left over. `makings.deal` in `public/makings.js` is the only code for it. Everything else is a row:

```js
scene:{
 goods:{coins:['coin','coins'],pie:['pie','pies']},
 player:{has:{coins:6},room:{apple:6,pie:4}},
 mine:{coins:'coins',pies:'pie'},
 kinds:{inn:{…,has:{coins:48},room:{coins:96},makes:{coins:{every:3,count:3}},shows:['coins']}},
 deals:{
  sale:{who:{gives:{pie:1}},what:{gives:{coins:12}}},
  feed:{who:{gives:{peel:2},left:{truffle:1}},what:{gets:{food:2}}},
  theft:{part:true,what:{gives:{coins:10}}}},
 rules:[{on:['touch','stay'],when:{who:'player',what:'inn'},do:[{deal:'sale'}]}]}
```

- Any actor and the player can own things: `has` at the start, `room` as the most that fits. `makes` fills a shelf again by itself. `shows` writes the stock beside the `mark`.
- In a deal each side `gives`. The other side gets just that, unless `gets` says what it turns into on the way. `left` is what is left over with someone: peel, dung, ash. In a plain sale nothing appears and nothing is lost.
- `lost` is how much of what a side gives goes nowhere. A vampire that drains 3 life and keeps 2 is `drain:{part:true,every:1,what:{gives:{life:3},lost:{life:1}}}`.
- `every` is how many seconds pass between two such deals while the same two stay together. Without it a `stay` rule deals twice a second.
- It happens whole or not at all. With `part:true` it takes what there is, so a thief leaves with less from a poor man.
- `{deal:'sale',from:'who',with:'what',times:2}`: `from` and `with` may also be `player`.
- `mine` copies what the player holds into the game's numbers, for `show`, `if` and `guide`.

The trading post and the market use the same rule. A trader there has a purse of 1,200 coins and a shelf, both filled again every day of the world. That is in memory only. Rivers, rain and soil keep their own physics. They would join as a holder with `count`, `take`, `add` and `room`, at the edge where water becomes a good, such as a filled bucket.

## The narrator

Every game has one. It is an invisible actor (`games.cast.narrator`) with a mind and no body: nothing meets it, and it never scores. It lays out the pieces before play begins, keeps the opportunity up while the game runs, and lays pieces out again when a rule asks. A game without a scene can have one too.

```js
narrator:{
 setup:{
  start:[{kind:'camp',name:'camp',at:[0,9]},{kind:'wolf',count:3,ring:[50,65]}],
  rack:[{kind:'ball',rack:5,gap:.057,at:[0,2]}]},
 keep:[
  {animal:'Red deer',when:{sex:'male',points:{min:2}},count:6,ring:[50,180],after:15},
  {kind:'drone',near:'post',home:'post',count:1,after:30}]}
```

**`setup`** holds layouts by name. `start` runs by itself. A rule runs any of them with `{setup:'rack',after:2}`. A layout that is laid again takes away what is left of the last time first, without an `ended`. `count:'$next'` reads the game's numbers at that moment, so one layout serves every round. Each reports `ready` with its name as `value`.

**`keep`** is how many there should always be, never an endless supply. All of them are there at the start, spread evenly around the player. Whoever is lost is replaced `after` that many seconds (10 if left out), out of the player's sight. Whoever is left far behind is let go, and somebody new turns up near the player. Each arrival reports `placed`, with `again:true` after the start.

**Rows.** `kind` is an actor of the scene. `animal` is a real wild animal by its exact name: it eats, flees, fights and falls like any other, and `when` chooses who it is, with the fields of the `animal` signal. `at:[right, ahead, up]` in metres from where the player starts, or `ring:[near, far]` with `up:[low, high]`, around the start for `setup` and around the player for `keep`. `steep:.22` with a ring looks for a place that lies at most that much higher or lower for each metre, so it can be walked to. `near` names another middle. `rack:5` is a triangle of five rows and `grid:[8,4]` is ranks and files, `gap` metres apart, each rank `rise` metres higher than the one before. `move:[right, ahead, up]` is the speed it starts with, in metres a second. `{kind:'player',at:[0,0]}` puts the player back where the game began, for a new round. `most` caps a counted row. A `name` can be used later as a place.

**A place the land has.** `{find:'water',name:'pond',within:280,reach:28}` in a layout names the nearest natural pond within that many metres. Rows can then say `near:'pond'`, with the `ring` measured from the shore, and a `guide` row can lead there. `reached` is told once, when the player comes within `reach` metres of the shore. There may be no pond (none is near, a shared world, another planet), so a row beside one takes `otherwise:[near, far]`, the ring around the usual middle in that case, and a `guide` row to it is passed over. `around.sites` in games.js is where another sort of place would be added.

**`field`** is how far the game reaches: `{width:46,ahead:66,behind:0}` in front of where the player starts, or `{radius:60}`. The player stops at its edge as at a rail. `face:'uphill'` first looks for an open slope within 280 m and starts the game at its foot, facing up. `games.site` shows what it chose. An actor that reaches an edge reports `edge`, with `left`, `right`, `near` or `far` as `value`.

**`controls`** is what the player can do meanwhile. Without it everything works as always. With it, whatever is not listed is off, on the keyboard, the mouse, the controller and the touch screen alike:

```js
controls:{side:true,run:true,tilt:[-30,50],use:true}
```

`side` and `forward` are the left stick. `turn` and `tilt` are the right stick, `true` for free or `[from, to]` in degrees, from the heading at the start and from level. `run`, `jump`, `use` (the tool in hand) and `tools` (changing it) are `true` or left out. `roam:true` keeps vehicles, flight, building and travel. The quick wheel stays, so a game can always be left. When the game is over, the controls, the place and the tool come back. Someone who gets away all the same, such as by a menu, has left the game.

A mode may have a `narrator` of its own. Its rows are added to those of the game. In a shared world wild animals are not placed, because friends would not see them.

## A game from a note

Nathan can ask for a game from inside the game, and it arrives without a new build. The path is the one for fix requests:

1. The note reaches Claude with a private link. The link returns the words, the place and, for a change to an earlier game, that game under `game`.
2. Claude writes the game as JSON, with the fields on this page. Start from the entry in `public/game-list.js` that is closest. `raid` is the answer to "make a game where wolves raid my camp".
3. Claude posts it with the answer. `public/game-check.js` reads it on the server. If anything is wrong, nothing is posted and the reply lists every problem with its place, such as `game.scene.kinds.wolf.look`. With `"trial":true` a good game is only checked and gets `{"fits":true}`.

   ```sh
   # answer.json: {"action":"answer","id":"ID","key":"KEY","state":"live","text":"One short sentence","game":{...}}
   curl -s https://nomanscraft.com/api/fix -H 'content-type: application/json' --data @answer.json
   ```
4. An open game on a linked computer asks for answers every 20 seconds. It checks the game again, puts it first in the Games dial and shows the text. The request in Tell Claude has Play and Remove.

A game is kept with its request, in the table `made_games`, not in a world or an account. A second answer to the same request replaces it. Only linked computers can read it.

Writing one well:

- Say in the answer what you assumed, and what you left out. If the idea needs something no field can do, build the part that works, name the missing part and hand that to the project as ordinary work. Never pretend with a rule that does something else.
- `my camp`, `my house` and the like: a game can't see what a player built. Place a `camp` in front of the player and say so.
- A game can hold the player to a field and to a few controls. See `field` and `controls`.
- A game can't change the hour, the weather or the land. Animals that live in water can't be actors yet.
- Every game needs a way to lose or a clock, a number that moves within the first 20 seconds, and a last result without `if`.
- Something that attacks a fixed thing needs `hp` on that thing, `solid:false` on it so a crowd can gather, a `stay` rule that harms it, and `stop` in the mind of the attackers.
- `within` in a mind is measured from where the actor is now. Leave it out, or make it larger than the ring it starts in, or it never comes.
- Rules on `hurt` carry `left`, so `set:{camp:'left'}` shows health on the card.
- A wolf at `speed:5.5` that starts 50 to 65 m out arrives in about 12 seconds.
- Our own names only. The site is public, so no names or characters from other games.

## Signals

| Signal | Fields |
|---|---|
| `animal` | `at`, `outcome` (`killed`, `hurt`, `injured`, `knocked`), `cause` (`rifle`, `blade`, `vehicle`), `by` (`player`, `other`), `pet`, `distance` in metres, `id`, `type`, `species`, and who it was: `sex`, `stage`, `mass` in kg, `antlers`, `points` (both antlers together), `horn` (0 to 1), `trophy` (0 to 100 against its own kind), `label` |
| `call` | An animal called within earshot: `species`, `metres`, `x`, `y`, `alarm` |
| `track` | The player checked a print or a dropping: `species`, `kind` (`prints`, `droppings`), `hours` since it was left |
| `travel` | `metres` since the last reading, `by` (`foot`, `animal`, `vehicle`, `wings`, `ship`) |
| `mood` | Told by a game, not the world: how the moment feels. `from` (any name), `danger`, `hush` and `after` from 0 to 1, `place`, and `seconds` it lasts (3). The music follows it. See `public/moment.js` |
| `drama` | Something big just happened, and one deep sound answers it: `what` (`omen` it is on its way, `blow` it struck, `arrival` something huge is here, `turn` it goes against you, `over` you came through), `power` from 0 to 1, `from`. The world tells these itself for blasts, storms, quakes, hunts, crashes and Titans. A game may report its own, for a boss or a last life |
| `vehicle` | `outcome` (`wrecked` once, when a crash ends it; `flooded` when water stops its motor), `kind` (`buggy`, `roadster`, `tractor`…), `driver` (`player`, `other`) |
| `fell`, `trim`, `mine`, `shape`, `undo`, `place`, `fit`, `square`, `door`, `roof`, `open`, `till`, `plant`, `adopt`, `photo`, `god` | What the lessons also watch. A plain detail arrives as `value` |

Who an animal is comes from `animalTraits` in `signals.js`, which asks `wildTraits.of` and falls back to a stand-in. Animals lost to hunger, predators, meteors or blasts are not reported yet.

To add one, call this where the thing really happens, once each time:

```js
globalThis.signals?.report('boat',()=>({outcome:'sunk',owner:'rival'}))
```

Report what happened, not what it is worth. Pass a function, so nothing is computed without a listener. For something measured over time, use `signals.measure(name,{reset,read})`, as `travel` does. Then a boat battle is one rule: `{on:'boat',when:{outcome:'sunk',owner:'rival'},add:{score:1}}`. Boats cannot be sunk yet, so that signal does not exist.

## Saves

A game writes nothing. Scores last until the page closes. Keeping them in saves or accounts needs Nathan's yes.

## Older game-like parts

They keep their own code and saves. The castle battle board is turn-based on its own screen, so it stays separate. Ranger jobs save progress and rewards, so moving them needs care with old saves. Pet chase and the raceway lap timer keep small scores of their own and are the easiest to move here: pet chase already has its signal (`pet:true`).

## Check

`node source/test-game-cast.mjs` plays the actors without a world. `node source/test-made-games.mjs` checks what the game check accepts and refuses, plays the wolf raid and sends a game through the server. `node source/test-games.mjs` checks that every game is data, ends and only names things that exist, then plays the rules, the card and the real rifle. In the game, open the quick wheel › Games, start one, pause, leave it and start it again with a controller.
