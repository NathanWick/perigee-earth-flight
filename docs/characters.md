# Characters

The engine is a playground for worlds. No Man's Craft and every other game are played inside it. Nothing about people belongs to one place, one person or one game.

**An ability asked for one character is an ability of all characters.** Put the rule in `public/trail.js`, let it read a trait, and give the trait a value that suits anybody. A character then differs only in data. Anyone can be walked out of their town into another and still talk, trade, run, fight and follow.

## Where things are

| Part | File |
| --- | --- |
| Everyone who can be met, with looks, traits and lines | `public/characters.js`, or a town's own script loaded after it |
| What people do | `live()` in `public/trail.js` |
| How people are drawn | `outfit()` and `resident()` in `source/outposts.h`, body parts in `source/people.h` |
| The trolls | `source/trolls.h`, the same joints and the same look data |
| Check | `node source/test-characters.mjs` |

## Add a person

```js
characters.add({
 id:'maple.baker',name:'Ada',title:'Baker',place:'Maple Street',
 x:120,y:-40,
 look:{skin:0xe2ab7c,hair:0x8a4a2a,coat:0xd8502e,trousers:0x37506e,cut:'bun',hat:'cap',belly:.4,height:.95},
 traits:{chatty:1,nerve:.8,roam:6},
 says:['The oven is still warm.','Mind the step.']
})
```

- Unknown fields and names throw when the page loads, so a typing mistake shows at once. `ordinary` and `plain` at the top of `characters.js` list every trait and look with its default.
- Without a `look`, a person wears one of the original village outfits.
- `characters.role(name, traits)` names a set of traits for people who share work. A person's own `traits` win over the role.
- `there()` returns false when the person's place is missing from this world. Call `characters.refresh()` when that may have changed.
- Two people cannot share a home. Saves and shared worlds know a person by `kind:x:y`. **Do not move a released person, change their `kind`, or reorder the first ten.** The server accepts kinds 3 to 6. Leave `kind` out to get 4.
- The wardrobe holds 128 looks. Keep about eight people within sight of each other. Past ten nearby, `crowding` in `outposts.h` keeps full detail for the closest.

## Add an ability

1. Add a trait to `ordinary` with a value that suits anybody. If most people should have the ability, it is on by default.
2. Write the rule beside the others in `trail.js`, as a function that takes the person and reads `traitsOf(o)`. `live()` lists the rules in order. The first one that acts has the turn.
3. Never compare a name, id, `kind` or position. If the rule needs something new about a person, that is another trait.
4. Move people through `m.solidStep`, so walls, trees, timber and steps work everywhere.
5. Test two people from different places in `source/test-characters.mjs`, one of them added by the test.

## Add a look

Looks are 32 numbers per person, written by `pack` and read by `outfit()`. Add new fields to the end of both, with a default that leaves everyone else unchanged. A new haircut, hat or item needs its name in `characters.js` and its shape in `people.h` or `outposts.h`, in the same order.

## Wear a look

Every look in the list can be worn by a player, from **Character › People**. Nothing needs adding: `characters.looks()` offers each different appearance once, with a picture drawn by `gearPortrait`. `characters.wear(slot,id)` dresses this player (slot 0) or a guest in a room (1 to 11), and `disguise()` in `people.h` reads it while the player's own rig keeps the joints, hands and tools. Height and leg length stay the player's. Trolls lend their mask and colours.

The choice stays on the device (`perigee.pilotLook`), never in a save. In a room it travels as the fraction of the tool number in `trail.kit()`, a 14-bit `characters.sign(id)`, so the server and older pages need no change. Do not rename a released `id`.

## Still separate

- Co-op players are drawn from `crew` in `people.h`, from an explorer outfit, or from a worn look. They share faces and limbs with everyone here, but are moved by a person.
- The three quest givers' quests are numbered by `job` in saves.
- Animals decide for themselves in `source/minds.h`. They have their own shared system.

## Trees and things

The same rule holds for the ground they walk on. A new place plants its trees through the shared tree system, so they chop, fall, burn and pass fire on by moisture. Do not draw a tree as decoration. Known decoration that cannot be cut or burned on its own: leaves in animal dens. Garden bushes at Pinecrest and in the zoo are real brush (`garden` in `source/rooms.h`); plant new ones the same way.
