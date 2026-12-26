# Making games

The world runs by itself. A game sits on top of it. It may put its own things into the world, says what happens when they meet, and keeps count. A game is a list of data. Making one needs no code unless it needs something that no game has needed before. Then add the smallest general ability to the shared files, never one for a single game.

| File | Job | May it change the world? |
|---|---|---|
| `public/signals.js` | The world reports plain facts: an animal was killed, 5 m were walked. It never knows who listens. | It only reports |
| `public/game-cast.js` | `createCast` moves a game's own actors and reports what happens to them. Knows nothing about scores. | Only its own actors, which leave with the game |
| `public/game-display.js` | Draws a game's things of the screen: sticks, sliders, buttons, meters, boards, pictures. | No |
| `public/games.js` | `gameRun` plays the rules of one game. `games` connects it to the clock, the card, the screen and the Games dial. | No |
| `public/directors.js` | Plays rules in the open world while no game runs, from `public/director-list.js`. | Only its own things |
| `public/happenings.js` | Events with a name, shown with the storms and floods. | No |
| `public/game-list.js` | Every game, as data. | `wild` sets how many animals there are while it runs, `charisma` how they take to the player |

With nobody listening to a signal, its facts are not even worked out. The rules of the open world listen to very few. Never put points, timers or goals in physics, animal, vehicle or terrain code. If a game needs to know something new, add a signal.

## A game

A game is one object. In this repository it is an entry in `gameList`, and it appears in the Games dial under Built-in games by itself. This one is complete:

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
- `add`, `set` and `max` change numbers. An amount is a number, the name of a field in the fact (`'points'`), so much per unit (`{points:10,mass:.2}`), or `[low, high]` for anything between.
- `every:{metres:100}` collects a field and applies the rule once for each full 100. The rest carries over.
- `say` is shown on the card. `{name}` is a field or a number of the game, `{gain}` is the change in score and `{left}` the time left.
- `'$name'` reads one of the game's numbers wherever a number is expected.

- `wait:.24` lets a rule answer only so often, in seconds. `sound:440` plays a short note and `sound:[523,659,0,784]` a tune of up to 12, where 0 is a rest. `sound:'snap'` plays one of the sounds listed under [Being watched](#being-watched-hunted-and-afraid).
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

**Kinds.** `r` is the radius it touches with, `size` the size it is drawn at. `look` is `rock`, `crate`, `bolt`, `drone`, `camp`, or one of three small aliens, `bell`, `walker` and `lantern` (shapes in `source/pieces.h`), a model of the game's own, or the exact name of any land animal or bird in `public/wild.js`, such as `Grey wolf`. An animal gets its own size, weight and gait, walks round trees, rocks and houses, and lies down for a while when it loses its last `hp`. It belongs to the game: it is not one of the wild ones and never joins them. `tags` are groups that rules can name. `hp`, `damage`, `worth`, `kg`, `bounce`, `spin` and `life` (seconds) are what they say. `weight:1` falls, 0 drifts. `hover` floats that high above the ground. `fixed` never moves. `solid:false` notices others without blocking them. `carried:true` can be picked up and `holds` says how many it can carry. `team` is its side. `effects:{damage:{gives:2,gets:0}}` says how much of the harm it does and gets arrives, 0 to 100, 1 if left out: at 0 it still collides and is pushed. `effects:{gravity:{gets:.2}}` multiplies its `weight`, and a rule can change it for one of them, from -5 to 5. `scene.player` may have it too. `passes` lists tags it never meets. `mark` shows a name and distance over it. `lasts:true` makes each of them somebody who comes back the next time the game is played, with its nature and what it learnt (docs/casts.md, "Characters that stay").

**Elbow room.** People and animals of a game never stand inside each other, also with `solid:false`, which only says that they don't bump into things. Several that are laid out on one spot, or that all follow the player, take places side by side. Use `passes:['tag']` or `ghost:true` for those who should overlap. Two that are `fixed` stay exactly where you put them.

**Models.** A game brings its own look as data: `scene.models` holds up to 40 models of up to 80 solid parts, and a kind names one in `look`.

```js
models:{
 windmill:{parts:[
  {shape:'tube',at:[0,0,2],size:[1.6,1.6,4],top:.6,color:'#e8dcc3'},
  {shape:'tube',at:[0,0,4.5],size:[1.3,1.3,1],top:0,color:'#b5482f'},
  {shape:'box',at:[1,0,3.6],size:[.06,4.4,.3],turn:[0,90,0],color:'#ffffff',spin:60}]}},
kinds:{mill:{name:'Windmill',look:'windmill',r:1,fixed:true}}
```

- `shape` is `box`, `ball`, `tube`, `ring` or `hull`. `size` is the whole length, width and height in metres, or one number for all three. A tube stands upright: its first number is how wide it is, its third how tall, and `top` how wide the upper end is compared to the lower one (0 is a cone). A ring lies flat, its first number is how wide it is and `thick` the radius of its rim.
- `at` is `[forward, right, up]` from the middle of the thing. `turn` is `[to the right, nose up, roll right]` in degrees. `spin` turns the part about its own up axis, in degrees a second, after `turn`.
- `hull` is the body of a ship, pointed at the bow and round at the stern, with a deck on top that you can stand on. `under` is its colour below `line`, a share of its height from 0 to 1. `sheer` is how many metres bow and stern stand higher than the middle, and `ends` are `[metres of bow, metres of stern, metres of slanting sides]`.
- `lights:{color:'#ffdc96',gap:2.4,rows:2,tall:1}` on a `box` or a `hull` gives its long sides rows of lit windows, `gap` metres apart, however long it is. They glow in the dark, and are not a part of their own.
- `color` is written `#e8dcc3`. `shine` and `metal` go from 0 to 1. `glow:true` lights it by itself.
- `size` on the kind is a scale, 1 if left out. `r` is what others bump into. It is worked out from the model if left out.
- The forward side goes first when the thing moves with `faces` or a `mind`. The middle of a `fixed` thing is on the ground, so build it upwards from 0. Anything else rests with its middle `r` above the ground, or `hover` metres above it.
- A part may be up to 200 m from the middle and 400 m long. The 512 nearest parts are drawn, so a crowd should have simple models. A name can't be one of the looks above or an animal.

**Minds.** `mind` is a list of wishes. The first that has a goal wins: `{seek:'food'}`, `{flee:'player'}`, `{go:'home',if:'full'}` (or `carrying`, `room`, `seen`, `unseen`). `stop` is how close it comes, `within` limits how far it sees, `speed` how fast it goes, and `pull` only bends its path a little. `{seek:'player',steps:true,stop:2}` follows in somebody's footsteps, up the stair and round the corner, where a straight way would end at a wall.

**Steering.** `{steer:'slider'}` goes where a stick or a slider of the screen points, at the thing's own `speed`, and never out of the field. With `to:'place'` the slider is a map of the field: its left end is the left edge. See "Things that stand on the screen".

**Playing as something else.** `{steer:'player'}` hands a thing to the player's own stick, keys or thumb, ahead being where they look. With a `view` behind that thing the player is it, and their own body stays out of the game. This is all there is to a runaway cart, a whirlwind or a hungry fish:

```js
view:{from:'behind',on:'me',distance:13,tilt:-20,at:[0,0,3]},
kinds:{me:{name:'You',look:'fish',r:1.6,speed:9,turn:36,mind:[{steer:'player'}]}}
```

`turn` is how fast it changes its way, in metres a second each second; without it, it answers at once. `player` in a rule, and `near:'player'` in the narrator, are then where that thing is. It keeps inside the narrator's field, and `controls` needs `side`, `forward`, `turn` and `tilt`.

**Riding down a real slope.** A kind with `coasts` lies on runners, skis or a smooth belly, and the land itself moves it:

```js
view:{from:'behind',on:'sled',follows:true,distance:6.5,tilt:-14,at:[0,0,1.1]},
kinds:{sled:{name:'You',look:'sled',r:.5,rests:0,kg:90,weight:1,coasts:{rub:.05,drag:.009,turn:1.7,grip:3.2,brake:5,push:3},mind:[{steer:'player'}]}}
```

Gravity pulls it down the ground as it is there, so the steepest way is the fastest. Left and right turn it, forward leans into the wind and kicks off when it is slow, back brakes. `rub` is the friction of the runners, `drag` the air, `turn` how fast it turns (radians a second), `grip` how soon it stops sliding sideways: 1 is ice, 8 is rails. `brake` and `push` are metres a second each second. Where the land falls away faster than it does, it flies. `landed` then tells `seconds` in the air with `value:'ground'`. Against a trunk or a rock it tells `value:'solid'` with the `speed`, and glances off. Low stones it runs over. `follows:true` in a `view` turns the camera with the thing and tips it with the slope, `follows:'turn'` only turns it. A slope of 20 to 40 percent is quick, 60 is wild.

**Hanging from a rope.** A kind with `hangs` can throw a rope at things and swing from them:

```js
kinds:{me:{name:'You',look:'climber',r:.7,kg:60,weight:1.35,hangs:{reach:50,reel:4.5,short:8,push:6,steady:.7,marks:'hold'},mind:[{steer:'player'}]},
 grab:{name:'Rope',screen:{form:'button',dock:'bottom right',label:'Rope'}}},
…
{on:'act',when:{value:'grab'},do:[{hook:'me',to:'hold'}]},
{on:'release',when:{value:'grab'},do:[{unhook:'me'}]}
```

`{hook:'me',to:'hold'}` finds the best thing with that tag within `reach` metres, rather ahead (where the player looks) and above than behind, and `hooked` tells which (`what`, `metres`). A new `hook` lets go of the old one. `{unhook:'me'}` lets go, and so does the rope itself when its thing is gone or changes into a kind without the tag: `unhooked` tells `speed`, `up` (metres a second) and `seconds`. The swing is only its weight and the taut rope, so what counts is when somebody lets go. `reel` pulls the rope in, so many metres a second down to `short`, `push` is how hard the hand can push in the air, `steady` takes sideways sway out, `color` is the rope's. The thing with the tag in `marks` that the rope would catch now stands out. Things to hang from are best `fixed`, and may well float in the air. One with a small `weight` below 0 that is not `fixed` pulls whoever hangs on it up. `landed` tells when it meets the ground. The built-in `skyhook` is this.

**As long as a button is held.** A button of the screen tells `act` when it goes down and `release` when it comes up, with the `seconds` it was held, by finger, key, mouse or controller. Where the player can't jump, the space bar and the A button are the first button too.

**Measuring.** `measures:{speed:'sled',gap:['sled','avalanche'],togo:['sled','goal']}` in the `scene` keeps numbers of the game up to date by themselves: how fast a thing is in metres a second, or how many metres lie between two things, edge to edge. `player`, a kind, a tag or a force of nature can stand there, `['me','ground']` is the height above the ground, and 9999 means that there is none. An avalanche or a mudslide is measured to its nearest moving snow, not to its middle. A meter, a rule and an `end` read them like any number.

**Growing and shrinking.** `{grow:'who',to:'$size'}` makes one thing larger or smaller than its kind, over about a second. `by:1.2` is so many times what it is now. `grow` is `who`, `what`, or a kind or tag. What it touches with, its weight and its picture grow alike, the camera of a `view` behind it moves away, and one that the player steers gets faster with the root of its size, as real things do. The built-in `twister` is this and the next paragraph.

**A whirl.** A kind with `whirls:{wide:1.5,high:6,pace:8}` and `holds:14` carries what it takes round in itself: so many metres out, up to so high, so many metres a second, all of it larger when it has grown. `{take:'what'}` then lifts anything, also what is `fixed` and has no `carried`. When there is no more room, the first one is thrown out over the land and is gone. Which rule takes what is up to the game: give things tags for how heavy they are and test the size with `if`.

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
| `grown` | A kind with `grows` turned into the next |
| `turned` | A kind with `turns` got warm or cold enough to become another: `degrees` |
| `cold`, `hot`, `mild` | Somebody alive, the player too, left the degrees they like (`mild` on a kind, 8 to 32 if left out) or is back in them: `degrees` |
| `blast` | An explosion went off. `value` is its size |
| `gaze` | The player sees `what`, a kind with `sight`. `outcome` is `began`, `holds` (four times a second) or `ended`, `metres` how far away it is |
| `heard` | `who`, a kind with `hears`, makes out a noise of `what`. See "Being heard" |
| `hooked`, `unhooked` | A rope caught `what`, or let go of it: `metres`, `speed`, `up`, `seconds` |
| `release` | A button of the screen came up: `value`, `seconds` it was held |
| `swept` | Snow or mud that runs, deep and fast enough, has taken `who`: `speed`, `depth` |
| `afloat`, `aground` | Something with `floats` was lifted off the ground by water, or came to rest on it again |
| `launched` | `who`, a boat on ropes, was let down until the water carried it |
| `flooding` | Water stands in the hull of `who`: `value` is how much of it is full in percent, told every 5, and `lean` how far it leans in degrees |
| `sunk` | `who` went down |
| `struck` | `who`, a character of a cast, hit `what` with lightning or a ray |
| `act` | The player pressed one of the game's buttons. `value` is its `id`, `what` the thing it was meant for. For a thing of the screen `value` is its kind |
| `moved` | A stick or a slider was moved, at most ten times a second. `value` is how far, from -1 to 1, with `across` and `up` |
| `chosen` | The player answered a question. `value` is the answer |
| `entered` | A section opened, the first one too. `value` is its name |
| `landed` | A kind with `breaks:true` met the ground or a solid |
| `fire` | The trigger, with the rifle in hand. While a game listens, the game decides what leaves the barrel |
| `shot` | A round really left the rifle. It takes nothing over, so a game can count rounds |
| `reached` | The player came to a place that the narrator found, once. `value` is its name |
| `placed`, `ready` | The narrator brought something, or finished a layout |
| `beat` | Time itself: `{on:'beat',every:{seconds:20}}` |

Physics reports `touch` too: `who:'vehicle'` or `who:'part'` (a loose wheel or door) against anything solid, with the same `speed`, `push` and `kg`. So `{on:'touch',when:{who:'vehicle',what:'drone',speed:{min:4}}}` works as written. `things.met` is the one place that tells it.

`who` did it, `what` it was done to. Both match a kind or a tag. A touch fits whichever way round the rule names the two. Also there: `friendly` (same team), `team`, `otherTeam`, `by` (who gets the credit), `damage`, `worth`, `free` (`what` can be picked up), `room` (`who` can carry more), `carrying`. A round from the real rifle is `who:'round'`, with `scene.round` as its damage. The sword is `who:'blade'`, with `scene.blade`.

**What a rule can do.** `{spawn:'mid',count,at,spread,speed,keep,after}`, `{harm:'what',by}`, `{remove:'who'}`, `{take:'what'}`, `{drop:'who'}`, `{deliver:'who'}`, `{push:'what',by}`, `{warm:'what',by}` in degrees, `{setup:'rack',after}`, `{leak:'ship',at,size,long}`, `{lower:'boat',by,speed}` and `{board:'ship',at,facing}` ("Boats, and whatever else floats"), `{change:'who',to:{kind,team,hp,mind,effects,learn,forget,lit}}`, `{feel:'who',what:'cold',by:0.2}` (a share from 0 to 1 that its `wants` weigh, [casts.md](casts.md)), `{all:'tag',to:{…}}` (the same for everything of a sort), `{bring:'ghost',at,ring,hidden,away,after}`, `{look:'who',up}`, `{voice:'snap',at,ring,after}`, `{noise:'what',loud}`, `{grow:'who',to}`, `{urge:'wolf',to:{seek:'camp'},for:60}`, `{blast:'who',size,harm,push,spares,after}` and `{strike:'tornado',at,power,after}` ("Forces of nature"). `at` is `who`, `what`, `here`, `home`, `player` or a named place. `keep` hands on `motion`, `team` and `credit`. `aim` is `ray`, `player`, `near` (straight at the player's end of the field) or `ahead` (away from it). `any:'raider'` lets one of a crowd do it.

**Characters of a cast.** With `cast:'ID'` on the game, a kind's `look` can be the id of anyone in that cast: `{name:'Raptor',look:'raptor'}`. It brings its shape, health, speed, nature and abilities, and `{go:'about'}` in `mind` lets it live by its own needs, which is what it does when the kind has no `mind`. `{change:'who',to:{learn:'medicine'}}` gives one of them an ability or a whole package of the cast. How to write a cast: [casts.md](casts.md).

**States.** `{change:'what',to:{kind:'sprout'}}` turns a thing into its next kind, in place: soil to bed, seed to flower, shut to open. `grows:{into:'ripe',after:20}` on a kind does it by itself after so many seconds and reports `grown`. `{all:'wet',to:{kind:'sprout'}}` changes everything of one sort in one moment, such as a night on a farm.

**Priorities.** `{urge:'wolf',to:{seek:'camp'},for:60}` puts one row of a `mind` above whatever they want now, for that many seconds. `urge` is `who`, `what`, a tag or kind of the game, or a kind of real animal by its exact name. Going home is `to:{go:'home'}`. How they get there is up to them, and real danger can still come first. A real animal can only be given something to `seek` so far, and not in a shared world. Never count on the exact order in which a creature weighs its wishes: it may get better from one build to the next.

**Explosions.** `{blast:'who',size:8,harm:6,push:14}` goes off at `who`, `what`, `here` or a named place. `size` is how many metres it reaches. Everything of the game in reach loses up to `harm` health and is thrown by up to `push` metres a second, less with distance. `spares` names a tag that is not touched. The player reports `hurt` with `lost`, and the game decides what that means. A `blast` is reported too. `size` goes up to 150. On water deeper than 2 m it throws up a white column of water instead of most of the fire. It looks, sounds and shakes like a real one and leaves the land, the trees and whatever the player built as they are.

**What is taken care of.** Contacts settle before rules hear of them. Something that ends, ends once, so two hits in one moment give one reward. One thing has one carrier. Fast things are followed over their whole step. Nothing vanishes with its carrier. Pieces of a split keep the motion of the whole. One rule makes at most 12 actors, a scene holds 120 (`most`), and children of children stop after 6 generations: `games.cast.stats.refused` counts what was held back. `games.trace` lists the latest events with their cause, the rules that answered and the points, so any score can be followed back to its first event.

## Boats, and whatever else floats

Floating is a field, not a sort of thing. A boat, a crate, a tree trunk and a horse float by the same rule, `public/afloat.js`, in any water of the world: rivers, ponds, the sea, rain that has gathered, a flood and a tsunami. Nothing has to say where the water goes.

```js
scene:{
 models:{ark:{parts:[
  {shape:'box',at:[0,0,-.75],size:[22,7,1.5],color:'#6d4526'},
  {shape:'box',at:[0,-3.4,1.5],size:[22,.25,3],color:'#9a6a3c'},
  {shape:'box',at:[-6.25,3.4,1.5],size:[9.5,.25,3],color:'#9a6a3c'},
  {shape:'box',at:[6.25,3.4,1.5],size:[9.5,.25,3],color:'#9a6a3c'},
  {shape:'box',at:[11,0,1.5],size:[.25,7,3],color:'#9a6a3c'},
  {shape:'box',at:[-11,0,1.5],size:[.25,7,3],color:'#9a6a3c'},
  {shape:'box',at:[0,5.45,-.85],size:[4.4,2.6,.16],turn:[90,-20.5],color:'#b98a55'},
  {shape:'box',at:[0,0,3.1],size:[22.4,7.2,.2],color:'#b98a55'}]}},
 kinds:{
  ark:{name:'Ark',look:'ark',tags:['boat'],floats:1.2,aboard:true,steer:{speed:6,turn:15},holds:40},
  deer:{name:'Deer',look:'Red deer',carried:true},
  crate:{name:'Crate',look:'crate',r:.5,weight:1,floats:true}},
 rules:[{on:'afloat',when:{who:'ark'},say:'The water has us'}]},
narrator:{setup:{start:[
 {kind:'ark',name:'ark',at:[0,14]},
 {kind:'deer',aboard:'ark',count:2}]}}
```

- `floats:true` keeps water out. How deep it lies follows from its weight and its size: it sinks until the water it pushes aside weighs as much as it does (`buoyancy` in `public/bodies.js`, one calculation for rafts, cars, ships and loose parts). `kg` is its weight; left out, that of its solids in wood. What it holds, what lies on its floors and the player count too, so a loaded boat lies deeper, and one with too much on it goes down until it is unloaded. A hull fills six tenths of its box: `floats:{full:.4,tall:1.5}` says otherwise, `tall` being how high its sides reach above its lowest solid. Set `tall` for a boat with a mast or a cabin.
- An older record names the draft in metres, `floats:1.2`. That still works and lies as before. It says how heavy the thing is if `kg` is left out, and such a boat never goes down under its load.
- In water shallower than its draft it stands on the ground and holds on, so a boat at the edge of a river stays where it was put. When a flood comes it lifts, goes as fast as the stream, turns with it, bumps along the banks, and stays where the water leaves it. It leans with the ground and the water.
- `motor:{power:30}` in kilowatts, `sail:{area:20}` in square metres and `keel:{deep:1.2}` in metres are parts with numbers of their own, for something that `floats`. Speed follows from them and from the hull: a longer, slimmer and lighter boat is faster, and eight times the power gives about twice the speed. Forward sets the sail, which draws from about 40 degrees off the wind and heels the boat. The keel keeps it from drifting sideways and holds it upright. With `steer.speed` as well, the motor stops pushing at that speed. Without a motor or a sail, `steer.speed` is what it does, as if it were rowed.
- `aboard:true` makes its solids floors, walls and ceilings. The player walks up a ramp and through a door, goes along with it, and looks out. Build the rooms from boxes: a floor, walls with a gap for the door, a roof. A door wants 1.9 m of height, and a step up may be .5 m. Its floor must lie higher above the lowest solid than it lies deep, or the room stands in water. The lowest solid is the keel. It needs neither water nor a rudder: a lift, a cart or a beast with a tower on its back carries people the same way.
- Whatever comes to lie on such a floor goes along (`public/frames.js`): a crate that falls onto a cart, an animal that walks on. It turns with the floor, slides when it leans more than about 17 degrees, keeps its way when it goes over the edge or the carrier is gone, and may carry things itself. It needs no field and nothing has to `take` it.
- `steer:{speed:6,turn:15}` lets the player take the helm with Y and drive with the stick or WASD: metres a second through the water, degrees a second. The stream still carries it, so nobody goes up a flood that is faster than the boat. `at:[forward, right, up]` is where whoever steers stands, the highest deck if left out. In a game that lists its `controls`, the buttons "Steer" and "Let go" appear by themselves, and only what the list allows works: leave `forward` and `side` in. `steer` also works on land, for a cart without `floats`.
- `holds` with `aboard` gives whatever it carries a place on a floor, apart from the others and away from the door. A row `{kind:'deer',aboard:'ark',count:2}` starts them there. `{take:'what'}` and `{deliver:'who'}` bring them on during the game. `berths:[[forward, right, up, degrees], …]` names the places yourself in metres from the middle of the model, up to 60. `berth:3` asks for the third place, on a kind (`lion:{…,berth:3}`), on a row with `aboard`, or in a rule: `{take:'what',for:'who',berth:'$pen'}`. If somebody stands there, it is the next free one, so a pair can both ask for the first of two places. Everybody keeps their place when others leave.
- A boat rocks by itself, with everything on it: more wave, more rock. Wind, a fast stream and the front of a flood raise the waves, and a turn or a blow tips the hull too. A small boat rocks harder and quicker than a large one, and one that lies on the ground does not. A rule makes rough water by calling a storm, a hurricane or a tsunami near the boat.
- When the deck leans far, about ten degrees, or the boat hits something, whatever is loose slides: animals, people of the game and things with `carried:true`. They stop at walls, fences and each other and never fall overboard. An animal that slid lies down, and walks back to its place when it is calm. Cargo stays where it slid. Everything else that is held, such as a cage or a cabin made as a kind of its own, is part of the boat: it leans with it and never slides. So build a pen as a kind with a `model` and no `carried`, and its fences hold the animals. The player slides too, a little later than the animals.
- An animal of the game with `floats` swims to where it wants to go and drifts with the stream. One without stays on the bottom.
- `afloat` and `aground` tell when something with a draft leaves the ground and comes to rest on it again. `wet` and `dry` tell about the water itself.
- **A hole.** `{leak:'ship',at:[88,13,-6],size:9.5,long:84}` opens the hull at a place on it, `size` in square metres, over a `long` stretch of it. Water comes in as fast as the depth outside presses it (`public/flooding.js`), the ship settles, tips to that end and side, and goes down when it can't carry itself any more. `floats:{full:.65,tall:22,rooms:16,walls:14}` divides the hull into rooms one behind the other, with walls so many metres high: water runs over them into the next one. So a ship with one open room floats on and one with six doesn't, and nobody has to say so. `halves:true` adds a wall along the middle, as warships have: the water stays on the side of the hole, and a ship with enough of it on one side rolls over. In shallow water a hull comes to rest on the bottom, on its keel, its side or its deck. Give it a true `kg`. `flooding` and `sunk` tell the rules.
- **Boats on ropes.** Something held on a deck goes over the side with `{lower:'boat7',by:20,speed:.6}`: metres down, metres a second. Where the water takes its weight it comes off the ropes and is `launched`. Before that it goes along with everything the ship does.
- **On board.** `aboard:{on:'ship',at:[-66,-6,8],facing:200}` on a mode begins on a deck, `at` being forward, right and up on it, and `{board:'ship',at:[…]}` in a rule puts the player there later. A row `{kind:'sailor',on:'ship',at:[12,31,17]}` puts somebody on a deck who may walk about, and here `at` is right, ahead and up. A row with `aboard` gives them a fixed place instead. `{take:'who',for:'boat7'}` takes somebody with `carried:true` into a thing by its tag.
- **Lamps.** `lamps:[[forward,right,up,power],…]` on a kind, up to 40, `power` .1 to 6, light what is around them at night, wherever the thing goes. The nearest few are used. `{all:'ship',to:{lit:.35}}` dims them with the windows, 0 puts them out.
- To wash something away, start a flood or a tsunami upstream of it, by a rule. Look for a gorge with a river: between steep walls the water stays high. To carry a ship a long way, give the tsunami a `life` of some minutes and a `reach` from where it starts to well past the goal: `{strike:'tsunami',at:'upstream',power:5,life:240,reach:700}`.

## Things that keep to a line, and their sound

An aircraft, a lander, a train or a guard on a round follows a course: a line of points in the scene, in metres right of, ahead of and above the ground (or the water) where the thing should be.

```js
scene:{courses:{
  pass:{points:[[-900,300,60],[0,250,40],[900,400,90]],speed:70},
  landing:{points:[[0,-1200,228,0],[0,-400,91,46],[0,-90,36,100],[0,0,0,160]],rest:'end'}},
 kinds:{plane:{look:'plane',r:4,flies:'wings',hums:'propeller',loud:1.2,mind:[{along:'pass'}]}}}
```

- **`courses`** holds them by name, up to 24 of up to 40 points. Either `speed` gives one speed in metres a second, or the fourth number of every point is the second at which it is reached. `loop:true` goes round for ever and needs `speed`. `rest` is `start`, `end` or `both`: there it sets out from standing or comes to a stop. Curves are smooth, and the height never swings below or above the points around it, so a landing ends on the ground.
- **`{along:'landing'}`** as the first row of a `mind` takes it, and `after` waits that many seconds first. Nothing stops it on the way, but `touch` is still told. At the end `arrived` is told, with the name of the course as `value`, and the rows below it apply. `change` or `all` with a new `mind` sends it on another, or on the same one again.
- Whoever sets out beside the first point stays that far beside the line, so several on one course are a formation. What is made of several kinds, such as a ship and what stands on it, moves as one the same way. Height counts too: put the parts of one thing at the same place, or give them the third number of `at`.
- **`flies:'wings'`** leans into its turns and points along its way, up and down as well. **`flies:'thrust'`** stays level and leans the way it has to push, like a helicopter or a lander, and blows up dust, or spray over water, when it comes close to the ground. Where there is no air the dust flies off flat and fast. Without `flies` a thing stays upright and looks where it goes.
- **`hums`** is a sound that goes on as long as the thing is there and moves along with it: `propeller`, `rotor`, `jet`, `rocket`, `motor`, `steam` or `band` (a few strings that play a slow waltz), `loud` 0.1 to 5 times. It is fainter and duller far away, comes from its side, and its pitch falls as it goes by. Whoever sits in the thing hears it from inside. Without air nobody else hears it. A `rocket` is quiet once its course is over.

A new sound of this sort goes into `made` in `public/hums.js` and into `hums` in `public/game-check.js`, for every game at once.

## Warmth

Any thing of a game can give warmth and get it, and change by it. Nothing is worked out for a game that uses none of these words, and next to nothing for what is as warm as its surroundings.

```js
kinds:{fire:{name:'Fire',look:'camp',fixed:true,heat:{power:40}},
 ice:{name:'Ice',look:'crate',kg:30,degrees:-10,turns:[{above:0,into:'puddle',takes:334}]},
 puddle:{name:'Puddle',look:'crate',kg:30,turns:[{below:0,into:'ice',takes:334}]}}
```

- `heat:{power:40}` is what it gives off, in kilowatts. A campfire has about 40, a burning house thousands. Below 0 it cools what is near. Twice as far away is a quarter as warm.
- `degrees` is how warm it is when it appears, in degrees Celsius. A stone of 900 warms what lies near it until it has cooled. Left out, it is as warm as the air.
- `turns` changes it into another kind `above` or `below` some degrees. `takes` is what that needs in kilojoules a kilogram: 334 for ice, so it stands at 0 degrees until all of it has melted. Left out, it turns at once.
- How fast it warms follows from `kg` and `r`: a cup is quick, a boulder slow, and water takes heat thirty times as fast as air. An hour of the world passes in a minute of the game. `effects:{heat:{gives,gets}}` turns either way up or down: with `gets:0` it keeps its warmth for good.
- The air has the degrees of the place and the season, 6.5 less for each kilometre up. `physics.degrees` says it for the whole game. Burning trees and houses of the real world warm the things of a game too.
- `mild:[8,32]` is where somebody is comfortable. Outside it they feel `cold` or `hot`, shares their `wants` can weigh ([casts.md](casts.md)): `wants:{warm:{for:{cold:1},go:{seek:'fire',stop:2}}}`. `{warm:'who',by:20}` in a rule adds degrees at once.

## Sections, buttons and a screen of its own

A game can strip the world down to what it needs: a farm seen from above with three buttons, a shop where nobody walks, then the farm again. Everything here is optional, needs `solo:true` and is put back when the game is over.

```js
begin:'farm',
sections:{
 farm:{
  controls:{side:true,forward:true,run:true},
  view:{from:'above',distance:14,tilt:-52},
  screen:{bare:true,color:'#e8803a',paper:'#fff3d6',ink:'#4a2f1b',bars:[{name:'Energy',value:'$energy',most:24,color:'#f2a33c'}]},
  acts:[
   {id:'water',name:'Water',near:'dry',within:.5,if:{energy:{min:1}}},
   {id:'shop',name:'Go to the shop',near:'wagon',within:1.5}],
  rules:[
   {on:'act',when:{value:'water'},add:{energy:-1},do:[{change:'what',to:{kind:'wet'}}]},
   {on:'act',when:{value:'shop'},go:'shop'}]},
 shop:{
  controls:{},
  rules:[
   {on:'chosen',when:{value:'seeds'},add:{coins:-12,seeds:3},more:true},
   {on:'chosen',when:{value:'bye'},go:'farm'},
   {on:['entered','chosen'],ask:{name:'Nell',text:'You have {coins} coins.',choices:[
    {say:'3 seeds for 12 coins',value:'seeds',if:{coins:{min:12}}},{say:'Goodbye',value:'bye'}]}}]}}
```

**`sections`** are parts of one game. One is open at a time, `begin` first (the first one if left out). `go:'shop'` in a rule opens another and reports `entered`. A section may have `intro`, `controls`, `show`, `guide`, `rules`, `end`, `acts`, `screen`, `view` and `physics`. Its own come first, and what it leaves out is the game's. The game's numbers and things stay when the section changes.

**`acts`** are buttons for what can be done right here. `near` is a kind or tag that must be within `within` metres of the player, `when` tests that thing and `if` the game's numbers. Up to four that fit are shown, in the order of the list. They answer to Y, R, F and G, to the controller's buttons and to a tap, and the first also to a click if `use` is off. Each press reports `act`. `wait` is how many seconds must pass before the next. The controls have to be listed, without `roam`, so that the keys are free. Don't name keys in your texts: the card shows them, and they differ on a controller and a phone. Q and E step sideways. In a game whose texts name the key E, made before that, E is still the first button instead of Y. `tool` shows the real tool at work in the player's hands: `hoe`, `seeds` (with `seed:'Turnip'`, a plant from the list below), `tin` for water, `pick`, a hand that reaches out, or `eat` and `sip`, a bowl or a teacup lifted before the eyes. It is only the picture, what comes of it is up to the rules.

**`ask`** in a rule opens a talk box with 1 to 8 choices. The game and its clock hold still until one is chosen, and the answer is reported as `chosen`. A choice with an `if` is only offered when it holds, and at least one must have none. `face:'nell'` puts a picture of that person of `scene.people` beside the words.

**`screen`**: `bare:true` puts the world's own readouts away, and `world:['map','tools','readouts']` keeps some of them. `bars` are up to four meters. `quiet:4` fades the card out 4 seconds after the last thing that was new on it, and 0 keeps it away. On a touch screen it stays, because the way out is on it. `color`, `paper` and `ink` dress the buttons, bars and the talk box.

`card:false` takes the clock, the title and the numbers off the usual card, for a game with a board of its own. What a rule says still shows there, and so does the way out on a phone.

**`view`**: `from` is `above`, `behind` or `eyes`, `distance` 2 to 30 metres, `tilt` the angle of the picture, down below 0. From above the picture never turns and the player walks up, down, left and right in it. `lens` is the angle of view in degrees, 15 to 90, and the world is normally seen at about 63. A small one brings everybody closer and makes them larger without changing the place of the camera: `{from:'above',distance:8,tilt:-37,lens:36}` is a cozy farm. From about 12 m the camera goes no farther back, so use a wider `lens` to see more.

## Things that stand on the screen

A joystick, a slider, a button, a meter, a score board, a row of lives. Each is a thing of the game like any other: a kind in `scene.kinds`, brought by the narrator or by a rule, that can be pressed, changed, harmed and removed, and can set off anything else. It only stands on the screen and not in the world. It stays in its spot while the player moves, lies on top of the picture, and no physics touches it. A kind is one of these when it has `screen`. It then needs no `look`, `r` or `kg`.

```js
scene:{
 pictures:{ship:{size:[7,4],parts:[{shape:'pixels',rows:['...a...','..aaa..','aaaaaaa','a.a.a.a'],colors:{a:'#83f6c4'}}]}},
 kinds:{
  cannon:{name:'Cannon',look:'crate',r:1.5,speed:19,ghost:true,hover:1,by:'player',mind:[{steer:'slider'}],faces:'ahead'},
  bolt:{name:'Bolt',look:'bolt',r:.5,life:1.3,passes:['cannon']},
  slider:{name:'Steering',screen:{form:'slider',dock:'bottom',size:[56,10],knob:'ship'}},
  fire:{name:'Fire',screen:{form:'button',dock:'bottom right',label:'Fire',again:.3}},
  board:{name:'Score board',screen:{form:'board',dock:'top',letters:'arcade',rows:[['Score','{score}'],['Time','{left}']]}},
  lives:{name:'Lives',screen:{form:'picture',dock:'top left',picture:'ship',size:7,count:'$lives'}},
  ark:{name:'Ark',screen:{form:'meter',dock:'left',way:'up',label:'Aboard',value:'$aboard',most:20,steps:20}}},
 rules:[{on:'act',when:{value:'fire'},do:[{spawn:'bolt',any:'cannon',aim:'ahead',speed:48,keep:['credit']}]}]},
narrator:{field:{width:44,ahead:50,behind:0,face:'flat'},controls:{},
 setup:{start:[{kind:'cannon',at:[0,4]},{kind:'slider'},{kind:'fire'},{kind:'board'},{kind:'lives'},{kind:'ark'}]}}
```

The built-in game `cannon` is built like this. `GET /api/games/examples` has all of it.

**Bringing it.** A row in a layout is only `{kind:'board'}`, without `at` or `ring`. `spawn` in a rule brings one later, `remove` takes it away, `life` lets it go by itself after some seconds, and `change` or `grows` turn it into another, such as a green lamp into a red one. `sections:['farm']` shows it only in those parts of the game, and `if:{keys:{min:1}}` only while that holds.

**Where it is.** These are words and shares of the screen, never metres.

- `dock`: `top left`, `top`, `top right`, `left`, `middle`, `right`, `bottom left`, `bottom` or `bottom right`. Things in one dock line up, the first one nearest to the edge. The middle ones make way for those beside them, and `left` and `right` for the corners, also on a phone held sideways.
- `size`: a number or `[wide, high]`, in hundredths of the shorter side of the screen. 100 is as wide as a phone held upright, so what stands side by side should not add up to more than 90.
- `shift:[right, up]` moves it from its spot, in the same measure. `layer` from 0 to 9 says what lies on top.

**Forms.**

| `form` | What it is | Its own fields |
|---|---|---|
| `stick` | A joystick, pushed any way | `knob` |
| `slider` | A knob on a track. `way` is `across` or `up` | `knob`, `sets`, `range`, `stays`, `rest` |
| `button` | Something to press | `again:.3` presses again so often while it is held |
| `meter` | How full, how far, how healthy. `way` is `across`, `up` or `round` | `value` and `most`, or `of`. `steps` cuts it into so many pieces |
| `board` | A score board, a sign, a box of words | `title`, `text`, `rows:[[label, text]]` |
| `picture` | Only a picture | `count:'$lives'` shows it so many times |

`of:'camp'` on a meter shows the health of that thing. `press:true` makes a meter, a board or a picture a button too. All may have a `label`. Words take `{score}`, `{left}` and the other numbers of the game.

**Controls.** A press reports `act`, with `value` = its kind and `what` = the thing. So a rule can fire a gun, open a gate, start a storm or go to a shop. A stick or slider reports `moved`, and does its work in three ways that can be combined:

- It is the player's own input. A stick goes in as walking, a slider as `side`, or as `forward` when its `way` is `up`. `input` says otherwise: `walk`, `side`, `forward` or `none`. What the player's body does with it is up to `controls`: with `controls:{}` it stands still. The keys A, D, W and S, the left stick of a controller and the knob on the screen are one and the same. Whoever moves one sees the others move, so a game made for a thumb plays with keys as it is. On a phone it takes the place of the usual stick.
- It steers a thing: `mind:[{steer:'slider'}]` on that thing.
- It sets a number: `sets:'power'` with `range:[10,40]`. `stays:true` leaves the knob where it is put, and then it begins where the number is.

Buttons answer to Y, R, F and G and to the buttons of a controller, in the order they were brought, before the `acts`. Four have a key, more can only be tapped. A game with buttons needs `controls` without `roam`. On a computer the mouse is free to take hold of things while the player can't look around: without `turn` and `tilt` in the `controls`, or with a fixed `view`. Otherwise the keys do it.

**How it looks.** `color`, `paper` and `ink` colour one thing, or all of them if they stand in the game's `screen`. `round` is how round its corners are, `clear:true` leaves out the ground behind it, and `letters` is `plain`, `arcade` or `serif`. `picture` is what a button shows, and what lies behind a track, a stick or a board. `knob` is what is dragged. Each is a name from `scene.pictures`, a picture written in place, or one of the game's icons.

**Pictures** are flat and made of shapes, up to 40 of 40 parts each: `{size:[w,h],parts:[…]}`, measured from the upper left corner, in any unit. `box` and `ball` have `at` (their middle), `size`, `turn`, and a box `round`. `line` and `shape` have `points`. `pixels` has `rows` of letters and `colors` for them, a dot is empty, and `size` is one pixel. `edge` and `wide` draw an outline.

A look can also be shared by many games. In a cast it is a record of kind `display` with the same `screen` ([casts.md](casts.md)). A game names it in `look` and adds what it shows: `{name:'Fuel',look:'copperDial',screen:{value:'$fuel',most:50}}`.

## Physics and the world around

```js
physics:{gravity:.35,pace:1.2,jump:1.3,drag:.2,wind:[4,0],bounce:.6,world:'all'},
world:{weather:false,animals:false}
```

`physics` may stand in a game, a mode or a section. All of it is relative to the real thing, so 1 is normal: `gravity` for the player and everything of the game, `pace` how fast the player walks and runs, `jump` how hard they push off. For the game's own things, `drag` slows them in the air (a share a second), `wind` pushes them, `[right, ahead]` in metres a second each second, and `bounce` is what a kind has that says nothing itself.

`physics.eye` is how high the eyes of the player are, .15 to 1.72 metres. With `eye:.26` you are as small as a rat: grass is a forest, you fit under low roofs, and your hands and body are not drawn. Set `pace` and `top` to match.

`physics.world` is what the game's things collide with: `all`, `ground` (they pass through trees, rocks and houses) or `none` (they also ignore the land and rest on a level at the height of the start). The player always walks on the real land.

`world:{weather:false}` clears the sky and `world:{animals:false}` sends the wild animals away while the game runs. Friends' worlds and saves never see any of it.

`world:{grass:{tall:.5,thick:.6}}` says how tall and how thick the grass stands, as shares of the usual. These two numbers are the default, so in a game the grass is short and thin and nothing hides in it. `tall` goes up to 2 and `thick` up to 1. `{tall:1,thick:1}` keeps the wild grass and `{thick:0}` takes it away.

`world:{planet:'isles'}` plays on another planet: the record of kind `world` called `isles` in the cast the game names ([worlds.md](worlds.md)). Its size, pull, air, sea, climate and woods hold for everything in the game. The game begins at the landing place of that planet, or at its `place`. It opens in a world of its own that is never saved and cannot have `blank` or `event`.

`world:{blank:'grass'}` starts the game on an empty land in place of the Earth: level ground as far as anyone can see, with no rivers, roads, houses, trees, ore, wild animals or Titans, and calm weather until the game calls some. Everything that is there is what the game puts there.

| `blank` | The land |
|---|---|
| `grass` | A level meadow, 40 m above the sea |
| `sand` | A dry desert |
| `snow` | Snow that stays |
| `rock` | Bare rock, where water runs off instead of soaking in |
| `sea` | Deep open water with one low island about 500 m across. The player begins in its middle, and the water starts some 250 m away |

Floods, waves, storms, fire, digging and boats work as they do on Earth. A `flood` or `tsunami` on level ground spreads to all sides. The player begins in the middle and looks north, so `at:[right, ahead, up]` is east and north. Such a game opens in a world of its own that is never saved, so it needs `solo:true`, and it cannot have a `place`, `spots` or `event`. `world:{blank:'grass',animals:true}` lets wild animals live there, and `weather:true` the weather of the day.

`world:{month:5,hour:9}` shows another season and time of day, 1 to 12 and 0 to 24, with the light, the leaves and the snow that belong to them. `hour` may be one of the game's numbers, `'$hour'`, and the sun follows it. `world:{festive:false}` puts the holiday decorations out of the light. Only the picture changes: the clock, the calendar, the animals' day, gardens and saves go on as they were, and the real light is back when the game ends. `physics.top` is the most the player can do on foot, in metres a second, however fast they like to sprint. Set it in every game where something chases the player, or the chase means something else to everybody.

## A picture-book look

What makes a game look cute is all data. The built-in `farm` uses every line of this.

- **Big heads.** A look in `scene.people` takes `head` (.8 to 2.4), `eyes`, `legs` (short is cute) and `shoulders`, besides the fields of docs/characters.md. `face:'doll'` is a round picture-book face with large dark eyes. The sculpted faces are realistic and look odd on a head above 1.5.
- **A costume for the player.** `scene.player.look:'farmer'` dresses the player as one of `scene.people` while the game runs. Their own look comes back afterwards and is never changed in a save.
- **Real plants.** `plant:{of:'Turnip',grown:.5,rows:[2,2],gap:.85,size:1.2,up:.16}` on a kind grows the world's own plant on it. `grown` runs from 0, a seed, to 1, ripe, `rows` is how many across and deep, `up` how high they stand and `droop` how far they hang. When the kind changes into one with another `grown`, the plant swells to its new size. The plants are Radish, Tomato, Sunflower, Carrot, Lettuce, Corn, Beet, Onion, Garlic, Turnip, Potato, Yam, Pepper, Eggplant, Cucumber, Pumpkin, Melon, Squash, Pea, Bean, Strawberry, Blueberry, Daisy, Poppy, Rice, Wheat, Millet, Cabbage, Tea, Lavender, Reeds, Clipped bush and Flower cushion.
- **A word that floats up.** `pop:'+4 Turnip'` on a rule rises from the thing it is about.
- **Light and closeness.** Set `world.month` and `world.hour`, a small `view.lens`, and `field.facing:0`, which looks north with the sun behind the camera. Warm `paper`, `ink` and `color` in `screen` do the rest.

## Being watched, hunted and afraid

Everything here is for any game, and optional. Mister Withy (`withy` in `public/game-list.js`) uses all of it.

```js
world:{weather:false,animals:false,hour:0,festive:false},
physics:{top:5.8},
nerves:{value:'$dread',most:100},
scene:{kinds:{
 ghost:{name:'Ghost',look:'ghostM',hover:1.6,ghost:true,sight:46,
  mind:[{seek:'player',speed:2,if:'unseen'},{seek:'player',speed:0}]}}},
rules:[
 {on:'gaze',when:{outcome:'began'},wait:7,sound:'sting',more:true},
 {on:'gaze',when:{outcome:['began','holds'],metres:{max:20}},add:{dread:4}},
 {on:'beat',every:{seconds:20},do:[{bring:'ghost',at:'player',ring:[12,20],hidden:true},{voice:'snap',at:'ghost',after:.4}]}]
```

- **`sight`** on a kind is how many metres away the player can still make it out. Such a thing is checked four times a second: is it in the picture, near enough, and free of trunks, rocks, walls and hills? That reports `gaze`. Rules on `gaze` need at least one kind with `sight`. A game without one pays nothing.
- **`if:'seen'`** and **`if:'unseen'`** in a `mind` make one that only moves while nobody looks, or only hides while somebody does.
- **`bring`** puts something that is already there somewhere else, on open ground, facing the player. With `hidden:true` it never moves while it is seen, and only to where the player isn't looking. `away:'gate'` keeps it off the side where the gate is, so that a way out is never blocked. It reports `placed` with `again:true`.
- **`look`** turns the player's eyes to something, `up` metres above its middle. Keep it for one moment of the game, such as the end.
- **`voice`** plays a sound from where something is: fainter and duller far away, and from the right side. With a `ring` it comes from somewhere around `at`, where nobody stands.
- **`nerves`** ties the player's fear to one number. From 0 to `most` the heartbeat gets faster, the edges of the picture close in and it breaks up into static. The music follows. It is over at once when the game is. The static never flashes.
- **`arc:[80,100]`** beside a `ring` keeps a row to a part of the ring, in degrees to the right of ahead. Eight rows with an arc of their own are eight places all around, and never two together.
- **`field.face:'woods'`** looks for dense, walkable forest within 900 m and starts the game there.

The sounds are made in `public/game-sounds.js`, for `sound` and `voice` alike: `snap` (a twig), `rustle`, `creak`, `whisper`, `breath`, `knock`, `growl`, `sting` (strings, when something is suddenly there), `shriek`, `bell`, `gate`, `paper`, `shatter` (breaking glass), `crash` (falling timber), `propeller` (distant high-altitude engines), `siren`, `tram` (rails and streetcar bell), `cicada`, `simmer` (boiling pot), `clink` (bowl and cup), `tick` (wall clock), `fire` (crackling flames), `ring` (stunned ear-ringing), `steps` (footsteps passing by), `snore` and `roar` (something very large). A new one needs its name in `sounds` in `game-check.js` too, and a look at `node source/bench-loudness.mjs game`.

## Being heard

Noise works like sight, for any game, and is optional. The built-in `hush`, a blind dragon on its gold, uses all of it.

```js
physics:{top:'$top'},
scene:{player:{loud:'noise',audible:'near'},kinds:{
 dragon:{name:'Dragon',look:'Dragon',size:6,hears:'$ear',mind:[{go:'noise',speed:6,if:'heard'},{go:'rest'}]},
 bones:{name:'Old bones',look:'bonesM',fixed:true,solid:false}}},
rules:[
 {on:'heard',when:{who:'dragon',outcome:['began','holds']},add:{alarm:{value:22}}},
 {on:'touch',when:{who:'player',what:'bones'},wait:.8,sound:'snap',do:[{noise:'what',loud:15}]}]
```

- **Everybody who moves is heard**, the player and the game's own things, by one rule: faster, heavier and loaded is louder. How loud is said in metres, as far as an ordinary ear makes it out: 2 for a slow walk, 6 at 3 m/s, 13 at 5 m/s, 40 at a sprint. Crouching takes away more than half, rain up to half, and coming down from a jump thumps. Who stands still makes none.
- **`hears`** on a kind is how good its ears are. 1 is ordinary, 3 hears three times as far, 0 is deaf. `'$ear'` makes it one of the game's numbers, so a sleeper's ears can change. Four times a second it listens, and `heard` tells what it made out: `outcome` is `began`, `holds` or `ended`, `value` how clearly, from 0 at the edge of its hearing to 1 right beside it, `metres` how far away it was, and `here` is where the noise came from.
- **`{noise:'what',loud:15}`** in a rule makes a noise at `who`, `what`, `here`, `player` or a named place: a branch that cracks, a stone that lands.
- **`{go:'noise'}`** in a `mind` goes to where it last heard something, which need not be where the player is. **`if:'heard'`** and **`if:'unheard'`** choose a wish by whether it hears anything now, and **`{go:'rest'}`** lies down.
- **`scene.player.loud`** and **`audible`** each name one of the game's numbers. The first is how loud the player is now, in metres. The second is how close the loudest step is to being heard, and 100 means somebody hears it. Show it as a bar.
- An amount in `set` or `add` can be a range: `set:{quiet:[3,6]}` takes a whole number from 3 to 6, so nobody learns the rhythm by heart. `pace`, `jump` and `top` in `physics` can be one of the game's numbers, so a load slows the player down.

A `Dragon` or a `Unicorn` can be the `look` of a kind in any game, whether or not the player has turned on the mystical animals.

## What made them work

What made Mister Withy work, for the next one of its kind:

- Say in one sentence what to find and what to do about the danger. An easy mode with an arrow and a hard one without it.
- Give every place a shape of its own, so that a player can find the way back.
- Let the danger come from being seen first, and run later, for a few seconds that are clearly announced. Between chases it has to be quiet.
- A little slower than the player's `top` is a chase that can be won. The same speed leaves no room for one wrong step.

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

**`place`** is where on Earth the game begins: `place:{at:[33.5736,-111.392266],facing:212}`, latitude, longitude and the compass course the player looks along. Every `at:[right, ahead, up]` is measured from there. Without it a game starts where the player stands. A game with a `place` opens in a new world of its own, so no save is touched, and needs `solo:true`. **`spots`** beside it names up to 20 points on the map, at most 20 km away: `spots:{upstream:[33.57869,-111.383947]}`. The name works wherever a place does: `near` in a layout or in `watch`, `to` in `guide`, `at` in what a rule does. `/api/world` and the page `/games/scout` tell what a spot is like and give the numbers.

**`setup`** holds layouts by name. `start` runs by itself. A rule runs any of them with `{setup:'rack',after:2}`. A layout that is laid again takes away what is left of the last time first, without an `ended`. `count:'$next'` reads the game's numbers at that moment, so one layout serves every round. Each reports `ready` with its name as `value`.

**`keep`** is how many there should always be, never an endless supply. All of them are there at the start, spread evenly around the player. Whoever is lost is replaced `after` that many seconds (10 if left out), out of the player's sight. Whoever is left far behind is let go, and somebody new turns up near the player. Each arrival reports `placed`, with `again:true` after the start. With an `arc`, whoever was passed makes room for somebody new ahead, so a row of things goes on for as long as the player does. `level:true` in a layout or in `keep` counts `up` from the height of the middle, such as a player high in the air, and not from the ground.

**Rows.** `kind` is an actor of the scene. `animal` is a real wild animal by its exact name: it eats, flees, fights and falls like any other, and `when` chooses who it is, with the fields of the `animal` signal. `at:[right, ahead, up]` in metres from where the player starts, or `ring:[near, far]` with `up:[low, high]`, around the start for `setup` and around the player for `keep`. `steep:.22` with a ring looks for a place that lies at most that much higher or lower for each metre, so it can be walked to. `near` names another middle. `rack:5` is a triangle of five rows and `grid:[8,4]` is ranks and files, `gap` metres apart, each rank `rise` metres higher than the one before. `turn` faces it that many degrees to the right of ahead. `move:[right, ahead, up]` is the speed it starts with, in metres a second. `{kind:'player',at:[0,0]}` puts the player back where the game began, for a new round. `most` caps a counted row. A `name` can be used later as a place.

**A place the land has.** `{find:'water',name:'pond',within:280,reach:28}` in a layout names the nearest natural pond within that many metres. Rows can then say `near:'pond'`, with the `ring` measured from the shore, and a `guide` row can lead there. `reached` is told once, when the player comes within `reach` metres of the shore. There may be no pond (none is near, a shared world, another planet), so a row beside one takes `otherwise:[near, far]`, the ring around the usual middle in that case, and a `guide` row to it is passed over. `around.sites` in games.js is where another sort of place would be added.

**`watch`** is a list of invisible things that wait, like dominoes. Nothing meets them and nobody sees them. Each has a `name` and one of these:

- `at:[right, ahead]` with a radius `r` (3 m), measured from the start or from the place that `near` names. `near` alone will do. It reports `wet` and `dry` when water comes and goes, and `reached` when the player, a thing of the game or an animal the narrator brought comes inside. It looks while the player is within `within` metres (2,000). The first look only learns how things stand, so a pond is no news.
- `date:'1941-12-07T17:48Z'`, once, or `hour:7.5`, every day by the sun where the player is. It reports `due`. Whoever comes later still finds it going on for `lasts` minutes (60 for a date, 5 for an hour), and `late` says how many have passed.

Its name is `value` in the report, and also a place: `near:'riverbed'`.

**`field`** is how far the game reaches: `{width:46,ahead:66,behind:0}` in front of where the player starts, or `{radius:60}`. The player stops at its edge as at a rail. `face:'uphill'` first looks for an open slope within 280 m and starts the game at its foot, facing up. `face:'flat'` looks for level, open ground within 420 m, away from houses. `face:'woods'` looks for dense forest. A field of up to 24 m around is searched stone by stone, so that no tree or rock stands in it, and `facing` is the compass course it must have (0 is north). With a `seat` view that hangs behind the start, the ground under the camera is kept open too, so no tree stands in the picture. `games.site` shows what it chose. An actor that reaches an edge reports `edge`, with `left`, `right`, `near` or `far` as `value`.

**`controls`** is what the player can do meanwhile. Without it everything works as always. With it, whatever is not listed is off, on the keyboard, the mouse, the controller and the touch screen alike:

```js
controls:{side:true,run:true,tilt:[-30,50],use:true}
```

`side` and `forward` are the left stick. `turn` and `tilt` are the right stick, `true` for free or `[from, to]` in degrees, from the heading at the start and from level. `run`, `jump`, `use` (the tool in hand) and `tools` (changing it) are `true` or left out. `roam:true` keeps vehicles, building and travel. The quick wheel stays, so a game can always be left. When the game is over, the controls, the place and the tool come back. Someone who gets away all the same, such as by a menu, has left the game.

**`fly:true`** on the game itself keeps the suit's flight. Without it nobody flies in a game or a simulation: a second jump does nothing, and whoever is in the air when it starts glides down. The player can turn flight on for all of them with Flying in games on the Games dial, or Fly in games in Settings. Where `controls` are given, flying also needs `jump`. Flying animals and the free camera of a simulation are not affected.

A mode may have a `narrator` of its own. Its rows are added to those of the game. In a shared world wild animals are not placed, because friends would not see them.

## Games from anyone

The public list at `/games` takes games from anybody, and from any AI agent, over a small API. [Making and sharing games](games-api.md) is what they read. The server puts the sections above into `/games/guide.md`, so keep them right for a reader who has never seen this repository. `worker/public-games.js` is the API, `worker/games-page.js` the page and `public/game-portal.js` what opens a game in the world.

## One thing sets off another

Everything that happens is a signal, so a chain needs no code. One to many is a longer `do`. Many to one is a number for each that `if` looks at:

```js
{on:'reached',when:{value:'plateA'},set:{a:1},more:true},
{on:'reached',when:{value:'plateB'},set:{b:1},more:true},
{on:'reached',if:{a:1,b:1,open:0},set:{open:1},do:[{setup:'gate'},{event:'The gate opens'}]}
```

`{event:'The dam breaks',what,why,at,r,seconds,tone}` gives what happens a name. It then stands with the storms and floods: in the event viewer, on the maps, in Running events and on the diagnostics tool. `seconds` (20) is how long, `over:true` ends it early. The same name again renews it. It changes nothing in the land. Every world event and every named event reports `event` when it begins and ends, so it can set off the next one.

A chain always ends: named events follow each other at most 6 deep and 8 at a time, a layout that is laid again takes the old one away, and things are limited as in every scene.

## Forces of nature

Every force of nature is something a rule can call, like any other thing: which one, where, when and how strong.

```js
{on:'act',when:{value:'go'},do:[{strike:'hurricane',name:'first',at:[200,900],toward:'gorge',power:3}]},
{on:'strike',when:{who:'first'},say:'Another one is coming',do:[{strike:'hurricane',name:'second',at:[-300,600],power:5,after:40}]},
{on:'strike',when:{who:'second'},do:[{strike:'tsunami',at:'gorge',power:5,life:60,after:30}]},
{on:'touch',when:{who:'tsunami',what:'hut'},do:[{remove:'what'}]}
```

| `strike` | What it does | Own words |
|---|---|---|
| `tornado` | A funnel that crosses the place and goes on. It tears loose what can't hold on (`grip`) | `heading` or `toward`, `pace` (m/s), `wide` (.05 to 12), `follows`, `life` |
| `hurricane` | Rain and wind for 1,900 m around an eye. It grows for half a minute and lasts 10, or `life` | `heading` or `toward`, `life` |
| `haboob` | A wall of dust | `heading` or `toward` |
| `rain`, `thunderstorm` | The whole sky, for 5 minutes or `life`. Then the old weather comes back | `life` |
| `tsunami` | A wave. In water it starts there, on land it wells up first. It is over after half a minute. With `life` more water keeps coming for so long, and it runs up to 300 m down a valley, faster and deeper with more `power`. `reach`, 100 to 900 metres, lets it run farther and carry what floats along faster. Another one in the same water joins it | `life`, `reach` |
| `flood` | Real water that is let go here for 30 seconds, or `life`. It finds its own way down, lies in hollows and soaks in. A river swallows it, so use a tsunami there | `life` |
| `earthquake` | The ground shakes | |
| `avalanche`, `mudslide` | Snow or soil breaks loose and runs down the slope. On flat ground it stops at once, so choose a hillside. A thing or the player caught in deep, running snow tells `swept` with its `speed` and `depth` | |
| `fire` | A wildfire that spreads | |
| `volcano` | A cone rises and throws ash | |
| `meteor`, `meteor shower` | From the sky. They leave craters | `fall`: seconds until a single one lands (12), `push` |
| `nuclear burst` | A bomb from an aircraft | `fall` (12), `push` |

- **Where:** `at` is `[right, ahead]` in metres, up to 20,000, or a name: a place, `who`, `what`, `player`, `home`. Without it, it comes to where the rule's event happened. `ring:[50,200]` picks somewhere around that. `toward` names the place it goes to, `heading` is a compass course. Without either a storm comes toward the player.
- **Large and small.** A tornado with `wide:1` is about 100 to 180 m high, with `wide:.06` a dust devil of 6 to 11 m that turns under a blue sky. Rain, dark and lightning come with its size. `follows:'me'` keeps it wherever that thing is, multiplies `wide` by how far the thing has grown, reads `wide` and `power` again all the time when they are `'$name'`, and ends the storm with it.
- **When:** at once, or `after` so many seconds. For a date, an hour, water or somebody's arrival, use `watch` and a rule that waits for it.
- **Who:** anything a rule can listen to may set one off: a button, a domino, a character that notices another, the end of another force. A character of a cast can have it among its abilities (casts.md).
- **It is a thing of the game while it lasts.** Its sort and its `name` are its tags. So animals `{flee:'tornado',within:300}`, `tally` counts them, `guide` points at them, and `touch` tells what they reach. `damage` in that fact is `harm` from the call. Whether water really got to a thing is told by `wet`. The name is also a place that moves along with it.
- **`strike`** is told when it arrives (`value` is its sort) and `ended` when it is over. `{calm:'first'}` ends one by its name or sort, `{calm:'strike'}` ends all.
- **`harm` and `push`** on a meteor, a bomb or a volcano hit everything of the game around it when it lands, less with distance.
- The sky holds one storm: the next takes over from the last, also a tornado from another. Up to four tsunamis that start in each other's reach add up, and the first one's `reach` counts. One farther off runs beside them. Water that is on its way stays until it has run off or sunk away, wherever the player goes and whatever else begins. One hurricane hands over to the next without a lull. Eight forces can go on at once.
- `grip` on a kind is the wind in metres a second that tears it loose, and `lifted` is told then. In a hurricane that only happens to kinds that say so.
- **The player's world is safe.** A game with a `strike` opens in a world of its own that is never saved, with the land of a new world. It starts in the village, and leaving it brings the player back. So it needs `solo:true` and a `scene`, which may be as small as `{kinds:{}}`.

## Rules outside a game

A director is a record that plays in the open world while no game runs. It has the words of a game: `id`, `name`, `note`, `vars`, `rules`, `narrator` with `watch` and `setup`, and `scene` with `kinds`, `models` and `most` (40 at most). It has no clock, score, controls, `keep`, `field`, sections or deals.

```js
{id:'domino',name:'Domino',note:'Water sets a dragon free',
 narrator:{watch:[{name:'riverbed',at:[1520,-340],r:4}],
  setup:{launch:[{animal:'Dragon',near:'riverbed',ring:[60,120]}]}},
 rules:[{on:'wet',when:{value:'riverbed'},say:'Something wakes',
  do:[{setup:'launch'},{event:'The dragon wakes',at:'riverbed',seconds:90,tone:'bad'}]}]}
```

- `at` in `watch` is in metres east and north, as the world counts them. Rows in `setup` need `near`.
- `say` is a short notice. Notices wait for each other.
- `always:true` keeps the rules awake during a game. Things of the open world are away while a game runs.
- Add it to `public/director-list.js`. `gameCheck.director(record,species)` checks it, in the browser, in the test and on the server. A record that is refused is left out, with the reasons in the console. `directors.play([...])` tries one in a running game.
- What happened is kept in memory only. After a reload a date or a domino can go off again. Keeping it needs Nathan's yes, because it goes into saves.
- `strike` works too, but this is somebody's saved world, so only the forces that leave the land as it was: `tsunami`, `tornado`, `earthquake`, `haboob` and `hurricane`.
- With a `scene` it does not run in shared worlds, because friends could not see its things. `Dragon` and `Unicorn` only come while the mystical pack is switched on.
- Something far away is not followed: nothing waits farther than `within` from the player, and groups that travel far do not exist yet.

## A simulation: something that really happened

A simulation is a game with an `event`. It takes the player to where and when that happened, in a world of its own that is never saved, and plays out by the rules of the record. The player has a part in it or only watches. Every simulation is a file in `public/simulations`, at most 60,000 characters (a shared game: 40,000), named by its id of eight letters or digits, and has a line in `events` in `worker/index.ts`. The server writes it into the tables of `drizzle/0010_simulations.sql` when the file changes, and `/simulations` lists it. Its page needs a picture, `public/simulations/ID.webp`. Nobody outside can add one: `/api/games` refuses a game with an `event`. `public/simulations/tristate.json` is a storm with a family in its way, `nevada53.json` a bomb with a countdown, seen from three places, `titanic1.json` a ship that sinks with people on its decks.

```js
solo:true,
event:{name:'The Tri-State Tornado',date:'1925-03-18T20:31Z',at:[37.738,-89.42],place:'Near Murphysboro, Illinois',weather:'thunderstorm',
 about:'What this was, and what is invented',facts:['695 people died'],sources:[{name:'National Weather Service',link:'https://…'}]},
cinema:{bars:true,lens:48,shots:[{from:[95,-70,34],to:[60,-48,20],look:'ruth',seconds:7,title:'Near Murphysboro, Illinois',text:'18 March 1925'}]},
modes:[{id:'walk',name:'Be there',note:'…'},
 {id:'watch',name:'Watch as a camera',note:'…',camera:{at:[14,-16,3],reach:700,high:260,seats:[{name:'Beside Ada',on:'ada',at:[1.1,-2.2,.7]}]}}]
```

- **`event`** is the truth, and each fact needs one of its `sources`. `date` is UTC, between 1800 and 2099, and sets the sun, the sky and the season. `at` is latitude and longitude. `weather` is `clear`, `overcast`, `rain` or `thunderstorm`. Say in `about` which people are invented. For something from before people, add `ago:66040000`, in years: it is then listed by that age, with `when:'About 66 million years ago, in spring'` in place of a date, and `date` only sets the sun and the season. `land:[31.5,-93.8]` is where today's land looks like the land of that time, when `at` no longer does. Say in `about` that you did so. A `cut` may then skip up to ten years. Never put real private people in one.
- **`event.on:'moon'`** plays on the Moon: a sixth of the weight, no air, a black sky, and `at` is a latitude and longitude there. The sun stands as the date says.
- **`cinema`** frames it. `bars` are black bars, `lens` is the angle of view in degrees, `light` how far the camera opens up (1, up to 3 for a scene in low sun; on a world without air the stars fade with it, as in a photograph), and `shots` open the simulation: from one place to another, looking at a place or a thing. Places are metres right of, ahead of and above the player's place. The clock waits until the shots are over or skipped. What is said stands on the lower bar.
- **`camera`** in a mode makes the player a camera without a body. Nothing meets, sees or harms it. It flies within `reach` and up to `high`, and `seats` ride along on things: beside somebody, on a roof, in a cockpit. A camera has no `acts`.
- **`view:{from:'seat',on,at}`** puts a person's eyes on a thing for a section, such as the door of a cellar. They look round freely, and `tilt` is where they look first, down below 0.
- **`scene.people`** are looks for people: the colours, `cut`, `hat`, `face`, `body`, `height` and the rest of docs/characters.md. A kind with such a `look` walks on two legs and takes a `mind` like an animal. `hat:'dome'` with `gear:'air'` is a pressure suit: the visor is `trim`, the suit `coat`, its gloves and boots `boots`, the pack comes with it, and a player who wears it sees the gloves.
- **`{strike:'tornado',at:[14,3900],heading:69,pace:32.6,wide:12,power:5,life:330}`** in `do` starts a disaster of the world: all of them are under "Forces of nature". `heading` is a compass course. `pace` in metres a second and `wide`, 1 to 12 times a common funnel, are for tornadoes. A tornado wider than 2 also lays the forest flat. `{calm:'strike'}` ends it.
- **`{strike:'nuclear burst',at:[0,1067],kilotons:16,high:91,fuse:30}`** is a bomb that waits: `high` metres up, on a tower or in the air, and it goes off `fuse` seconds later without an aircraft. `high` and `fuse` belong together, and `kilotons`, 1 to 50,000, may go with them. The flash comes at once, the wave at the speed of sound. Its wind tears loose what has a `grip` below it: at 16 kilotons about 60 m/s a kilometre away, 22 at 2.3 km and 14 at 3.2 km. Such a bomb leaves no crater.
- **`{cut:'1953-03-17T14:30Z',title:'An hour later',text:'…',at:[-7,-2]}`** goes on later: the picture turns dark, the sun stands where it stood then, the strike and its cloud are gone, and the title shows. It is a moment after the event's `date`, at most a week. `at` puts the player there, looking ahead; a camera stays where it is. Things of the scene stay as they are, so move on what should have changed.
- **`grip`** on a kind is the wind in metres a second that tears it loose. Then `lifted` is told, and it lands where the wind drops it. Without `grip` it is 45 for something `fixed` and 22 for the rest. The player is told as `lifted` too, from `grip` on `scene.player` on, or 22.
- **`smokes`**, 0 to 1, on a kind lets it smoke, like singed paint or a ruin. For something that burns for hours, `smokes:{high:400,wide:14,thick:.8,oil:true,fire:true,at:[26,0,6]}` raises a column: `high` metres up, `wide` metres at its foot, black with `oil`, flames at its foot with `fire`, from `at` forward, right and up on the thing. It leans with the wind. Up to 12 columns are drawn.
- An event may have 80 rules, 32 setups, 100 rows in one of them and `most:240` things at once, where another game has 40, 8, 40 and 120.
- A mode may have a `cinema` of its own in place of the game's, and a row may stand up to 4 km away, for what is only seen from afar.
- **`inside:true`** on something that `holds` hides who is in it and keeps the wind off them. `drop` with a tag lets all of them out.
- **`scene.clear`**, `[[right,ahead,metres],…]`, up to 24 round places without trees, bushes, loose rocks and ore, for as long as the game runs. The ground itself stays. **`world:{crystals:false}`** takes the glowing crystals off the rocks of other worlds. Both work in every game.
- **`scene.town`** lays a city around the place, for as long as the simulation runs, on ground that is levelled for it. Everything is in metres east and north of the place. `reach` is how far the city goes and `blend` how far the wild land takes to begin after that. `level` is the height of its streets over the sea, `middle` its middle, `turn` the slant of its grid in degrees, `block` the length and depth of a block, `lane` the width of the streets between them and `seed` which houses stand there. `rivers` and `roads` are lines of `[east,north,half the width]`, up to 96 stretches together. Roads cross rivers on bridges. `clear` are round places `[east,north,radius]` without houses, `houses` is the share of lots with a house, 0 to 1, and `ground` the colour of the land, such as `#7d8a4e` for grass. `deep` is how deep its rivers are, 3.2 m if left out and up to 60. `sea:true` makes them arms of the sea, with steeper shores and the colour of salt water. So wide, deep strokes lay a harbor for real ships. The houses are drawn and cast shadows, and nobody can enter one. A house falls when the wind of a bomb passes it above `grip`, in metres a second as on a kind.
- **`{burn:.7,over:60}`** lets fire run through that share of the fallen houses, within so many seconds.
- **`{sky:'#c8401a',share:.8,light:1.3,over:12}`** gives the whole sky a colour of its own: the red of a forest fire, the dust of a storm, the soot after an impact. `share` is how much of the sky takes the colour (1 is all of it), `light` how bright the day is against a normal one (.05 to 2), `over` the seconds it takes to get there. With `from:150` it glows from one side only, low over the land, that many degrees to the right of ahead: a far fire, or a city at night. The haze over far land and the light on everything follow. `share:0,light:1` is the usual sky again, and it comes back by itself when the game ends. Every game can use it.
- **`{dim:1,over:.3,tint:'#000000'}`** covers the picture with a colour, from 0 for clear to 1 for all of it: eyes that are blinded, or that close. `after` waits first, in seconds. What is said and the black bars still show. Always end with `dim:0`.
- **`pose`** on a person's kind is how they keep still: `sit` at a table, `eat` there, or `duck` down on the ground.
- The light of a bomb falls through windows and doors. What the scene is built of and its people throw shadows in it, so a room is lit only where the light gets in. Give a wall its window frame as parts of a model, and nothing for the glass.
- `field.facing` turns the whole scene to a compass course, so a real road or a real storm lies the right way round.

Time is a number like any other: a rule on `beat` that adds 1 a second, and rules that wait for `t`. The server finds those rules as the moments of the event. Keep numbers and words to what the sources say, and check every line against them.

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
- A game can clear the weather or call a storm, rain or a flood ("Forces of nature"). It can show any hour (`world.hour`). Animals that live in water can't be actors yet.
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
| `catch` | The player landed a fish: `species`, `kg`, `cm`, `water` (`river`, `pond`, `sea`, `cave`), `x`, `y` |
| `track` | The player checked a print or a dropping: `species`, `kind` (`prints`, `droppings`), `hours` since it was left |
| `travel` | `metres` since the last reading, `by` (`foot`, `animal`, `vehicle`, `wings`, `ship`) |
| `mood` | Told by a game, not the world: how the moment feels. `from` (any name), `danger`, `pull` (how close something great is), `hush` and `after` from 0 to 1, `fuse` in seconds until something strikes (light ticks, then silence for the last three), `place` (any of `parts` in `public/music.js`, such as `titan` or `storm`), and `seconds` it lasts (3). The music follows it. See `public/moment.js` |
| `drama` | Something big just happened, and one deep sound answers it: `what` (`omen` it is on its way, `blow` it struck, `arrival` something huge is here, `turn` it goes against you, `over` you came through), `power` from 0 to 1, `from`. The world tells these itself for blasts, storms, quakes, hunts, crashes and Titans. A game may report its own, for a boss or a last life |
| `vehicle` | `outcome` (`wrecked` once, when a crash ends it; `flooded` when water stops its motor), `kind` (`buggy`, `roadster`, `tractor`…), `driver` (`player`, `other`) |
| `first` | The player sees a kind of animal for the first time in this world: `species`, `at`, `metres`. The save knows which were seen |
| `saw` | One notices another, told when it begins: `who`, `what`, `name`, `other`, `outcome` (`chases`, `flees`), `distance` between them, `metres` from the player. Wild animals beside the player decide it themselves. What frightened one may be missing. Things of a game notice whatever their `mind` seeks or flees, within `within`, also through walls |
| `game`, `power` | A game began, or a power was used in God mode: `name`. For the engine's own lists, a rule can't listen to them |
| `wet`, `dry` | Water reaches a thing of a game, the player or something in `watch`, or leaves it: `depth` in metres |
| `due` | A time in `watch` has come: `value`, `late` in minutes |
| `event` | A world event or a named one: `outcome` (`began`, `ended`), `name`, `metres`, and as `value` its sort: `floods`, `channels`, `inlets`, `rivers`, `tunnels`, `waves`, `strikes`, `storm`, `quake`, `wildfire`, `clouds`, `timber`, `crossroads` or `stories` (named ones) |
| `strike` | A force of nature that the game called has arrived: `value` is its sort, `who` its sort and its name |
| `arrived` | A thing reached the end of its course: `who`, `value` is the name of the course. Told only where `along` is used |
| `lifted` | A storm tears a thing of a game, or the player, off the ground: `speed` of the wind in metres a second |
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

`node source/test-simulations.mjs` checks every simulation, plays the first one without a world, with and without the player's help, and reads the tables back. `node source/test-directors.mjs` checks the rules of the open world, everything in `watch`, who noticed whom, named events and circles of them, and lets real water set off a domino. `node source/test-game-display.mjs` checks the things of the screen: what is refused, sticks, sliders, buttons and what they steer. `node source/test-game-display-play.mjs` plays them in a running game with a mouse, keys and two thumbs. `node source/test-game-cast.mjs` plays the actors without a world. `node source/test-made-games.mjs` checks what the game check accepts and refuses, plays the wolf raid and sends a game through the server. `node source/test-games.mjs` checks that every game is data, ends and only names things that exist, then plays the rules, the card and the real rifle. In the game, open the quick wheel › Games, start one, pause, leave it and start it again with a controller.
