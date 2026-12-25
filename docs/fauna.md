# Animals: how they look and move

Every animal also needs a record with `lore`, the short text players read when they first meet it: [casts.md](casts.md), "What players learn about it". `source/test-lore.mjs` checks it.

> New animals are records in the database, not code: see [casts.md](casts.md). This guide is for the ones already built in.

Every animal that isn't a bird is one file in `source/fauna/`, named after its entry in `public/wild.js`. The shared body is `source/fauna.h`. Birds are drawn by `source/birds.h` and its neighbours.

Nathan's words for the style: "keep them cute but realistic. artistically realistic". Real anatomy, proportions, markings and gaits. Slightly larger eyes, a slightly larger head and soft rounded shapes. Never a cartoon, never a toy made of balls and pipes.

## Working on one animal

```
export PATH=/opt/node24/bin:$PATH ZIG=<path to zig>
node source/fauna-roster.mjs --dev            # once, for quick builds
sh source/fauna-build.sh /tmp/look-104.wasm 104   # about 30 s, holds only this animal
node source/fauna-sheet.mjs 104 /tmp/look-104.png --wasm /tmp/look-104.wasm
```

The sheet shows it from four sides, as a female, young, eating, drinking, lying, at 14 and 40 m, dead, and four moments each of walk, trot and gallop. The number beside each name is its corner count. `--part looks` or `--part moves` draws half of it. The same sheet from another engine file shows the animal before: `--wasm <old wasm>`.

Before a release run `node source/fauna-roster.mjs` without `--dev`, then `source/forge.sh`.

## The file

It defines `void draw<number>(const Call &a)` in `namespace beasts`. Read `red-deer.h` (hooves, long neck), `grey-wolf.h` (paws, ruff) and `tabby-cat.h` (stripes, big eyes) first.

- Units are metres on an animal of scale 1. Ahead is +x, its left +y, up +z, the ground is z = 0. `pos(x,y,z)` gives a point, and `b.k` is what a radius is multiplied by in `rod`. `oval` takes its sizes without `b.k`.
- A `Plan` holds the resting shape: `Station`s from the rump to the skull (the first `torso` are the trunk, the rest the neck), a `Leg` for hind and fore, and the way it moves.
- `begin` works out the pose, `hide` draws trunk and neck, `legs` the four legs with your `hoof` or `paw`, `tail` the tail. Then open a scope with `Head head(b);` and draw the skull with `shell`, `eye`, `ear`, `nose`, `whiskers`, `line`. In there `pos()` starts at the skull joint and x runs along the muzzle.
- `paint(const Spot&)` returns the colour of a place on the resting body. Use `edge(a,b,v)` for soft borders, `blot(x,y,z,size)` for patches, `sin1` for stripes. A colour is carried by corners, so a mark smaller than about 5 cm on a deer needs an `oval` of its own when near.
- `loose` instead of `begin`, with `shell`, `hose` and `anatomy::vane`, is for bodies without four legs: fish, snakes, insects, crabs, jellyfish.
- `a.swimming` says it is in the water. `a.mounted` says someone rides it.

- Relatives share parts. `#include "lion.h"` in the tiger's file and call `lionPaw`. Every file starts with `#pragma once`. Helpers carry the name of their animal. `grey-wolf.h` has fur tufts and a ruff, `brown-bear.h` shaggy fur, `wild-horse.h` a mane and tail that stream, `red-deer.h` antlers and spots, `bison.h` wool and horns, `lion.h` and `tabby-cat.h` cat paws, ears and coat patterns, `fish-body.h` everything that swims.
- The graphics card builds the skins where there is one. `hide`, `shell`, `hose`, `rod` and `oval` need nothing extra. For many small patches that lie on the skin use `Fans` (see `giraffeCell`), and for a surface of your own `bodyChip::grid` with `Knot`s (see `zebraSew`), not `bead` and `soft` one by one: those stay on the processor. `node source/test-body-chip.mjs` compares both ways for every kind.

## What makes one look right

- Set the hip and shoulder joints near the middle height of the trunk, a little inside its width. The three bones of a leg add up to 5 to 12 % more than the joint's height. Then the thigh comes out of the flank.
- Give the trunk its real outline: withers, loin, tuck of the belly, depth of the chest. Give the skull a stop between brow and muzzle where the animal has one.
- `b.move` carries the true pace: `go`, `trot`, `gallop`, `cycle`, `wave(n,offset)`. Hang secondary movement on it: ears, mane, dewlap, belly, tail.
- `b.idle` gives breath, blink and ear twitches, different for each individual.
- `almond` draws a finer eye than `eye`, with a dark rim, two real lids and a slant: use it for pale irises.
- A sheet draws both sides of every face. The game may skip the back, so wind faces outward.
- Anything on the body uses `trunk(b,x,z)` for its place, so it follows when the animal lies down or gallops.

## Limits

- Under 9,000 corners for a plain animal within 8 m and never over 20,000. About half that when `b.close` is false, under 1,500 when `b.far` is true. `test-anatomy.mjs` refuses 24,000.
- Two animals never share geometry, idle movement never jumps, and the corner count must not change with time. `test-anatomy.mjs` and `test-expressions.mjs` check all three.
- Never draw by random numbers that change from frame to frame, and never keep state in the drawing.
- `bonds::neckBand` (called by `hide`) places the collar and tells the page where it hangs. A rig that doesn't call `hide` calls `bonds::band` itself.
- Every leg goes through `legs`, or calls `care::segment` and `care::finishLeg` itself: cuts and bandages hang on them.
- Keep the height of the back. Riders sit on the table `backs` in `public/companions.js`.

## The rounds of work

1. Look at the sheet of the animal as it is now (`--wasm` with the released engine) and write down what a real one looks like: proportions, outline, coat, face, gait.
2. Start from the nearest relative that is already done in `source/fauna/`.
3. Build, look at the whole sheet, fix the worst thing, repeat. Three to six rounds are usual. Look at the head larger with `--part looks` and a crop.
4. Stop when every picture on the sheet looks like the living animal: no gaps, no pieces that float or poke out, no flat or crumpled skin, feet on the ground, lips on the ground when eating, eyes open and alive, folded legs under the body when lying.
