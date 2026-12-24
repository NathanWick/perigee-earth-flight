# Adding a game

The world runs by itself. A game sits on top of it, listens to what happens and keeps count. Three files keep the two apart:

| File | Job | May it change the world? |
|---|---|---|
| `public/signals.js` | The world reports plain facts: an animal was killed, 5 m were walked. It never knows who listens. | It only reports |
| `public/games.js` | `gameRun` plays the rules of one game. `games` connects it to the clock, the card and the Games dial. | No |
| `public/game-list.js` | Every game, as data. | No |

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
- `end`: a list of conditions. The game ends when one is true.
- `results`: the first row whose `if` is true is shown. The last row has no `if`. `tone` is `good` or `bad`.

### Rules

A rule waits `on` one signal. Rules are tried from the top and the first that fits answers. `more:true` lets the rules below look as well.

- `when` tests the reported fact, `if` tests the game's own numbers. A test is a value, a list of allowed values, or limits: `{min,max}` include the limit, `{above,below}` do not.
- `add`, `set` and `max` change numbers. An amount is a number, the name of a field in the fact (`'points'`), or so much per unit (`{points:10,mass:.2}`).
- `every:{metres:100}` collects a field and applies the rule once for each full 100. The rest carries over.
- `say` is shown on the card. `{name}` is a field or a number of the game, `{gain}` is the change in score and `{left}` the time left.
- `'$name'` reads one of the game's numbers wherever a number is expected.

Games hold only data, so one can be saved, sent or edited later. The test checks that.

## Signals

| Signal | Fields |
|---|---|
| `animal` | `outcome` (`killed`, `hurt`, `injured`, `knocked`), `cause` (`rifle`, `blade`, `vehicle`), `by` (`player`, `other`), `pet`, `distance` in metres, `id`, `type`, `species`, and who it was: `sex`, `stage`, `mass` in kg, `antlers`, `points` (both antlers together), `horn` (0 to 1), `trophy` (0 to 100 against its own kind), `label` |
| `travel` | `metres` since the last reading, `by` (`foot`, `animal`, `vehicle`, `wings`, `ship`) |
| `mood` | Told by a game, not the world: how the moment feels. `from` (any name), `danger`, `hush` and `after` from 0 to 1, `place`, and `seconds` it lasts (3). The music follows it. See `public/moment.js` |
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

`node source/test-games.mjs` checks that every game is data, ends and only names things that exist, then plays the rules, the card and the real rifle. In the game, open the quick wheel › Games, start one, pause, leave it and start it again with a controller.
