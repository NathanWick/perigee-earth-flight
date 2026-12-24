# Routines: people and cars that live by the clock

Nathan's rule: what nobody touches follows a procedure in time, with a beginning and an estimated end. Once the player touches something, it weighs what matters now, and then becomes noise again. That has to hold for thousands of things, and fast-forward must still work. `public/routines.js` does this for Juniper City.

## A day is a few trips

- 3,600 people and 300 self-driving cars. Each is only a number. Name, home, work, pace and look come from that number, and today's trips from the number and the date. Nothing is saved.
- `when(i, t)` tells where one of them is at any moment, straight from the date. Skipping a day and stepping through it give the same answer.
- A trip is a leg: straight and curved pieces, each with a start time, a length and an even change of speed. Traffic lights are part of the leg, so nobody crosses at red.
- Only a trip that has ended is worked out again. After a jump in time all of them are, spread over some frames, and they show once that is done. Above 20 times normal speed the streets look empty.

## Waking and settling

- `awake` holds only the few that differ from their day. `late` is by how many seconds. They make up for it, or lose it when the trip ends.
- People near the player are ordinary people in `trail.js`: the same fear, hearing, talking, wounds and walking. `trail` tells `routines.crowd` who is busy, and their day waits. `routines.follow` leads them back to the nearest point of their way.
- A car weighs its wishes in `wants(car)`: follow the route, give way, get away from danger, regain control, limp on a flat tire, broken down. A new reason is one more line there. `things.mind('vehicle', car)` reads the same list.
- A car that is struck slides by its weight, stops and steers back into its lane. Tires and engine are parts from `things.bodies`. One that broke down is towed once the player is 420 m away.

## Joining in

- `routines.bodies(near)` gives outlines in the form of `buggy.bodies`, so vehicles, loose parts, animals and the player on foot meet these cars without knowing what they are.
- `metro.js` draws the cars (`drive`), and `metro.h` keeps a short list for the software view.
- Off in shared worlds, on other planets and far from the city.
- Another town needs its own homes, work and streets in `survey`. The rest stays the same.

Run `node source/test-routines.mjs`.
