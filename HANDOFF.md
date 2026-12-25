# No Man’s Craft

## Input delay

- A press acts in the frame that reads it, and the picture of that frame shows it. All that is left is the wait for the next picture of the screen, then the browser, the graphics chip and the screen itself.
- Physics runs in ticks of 1/120 s. The view used to be blended between the last two, which showed everything one tick (8.3 ms) late. `walkingView` and `flyingView` now carry the last tick on to this very moment. `lead` holds a fast step back near something solid, and a fall ends on the ground. Heights count from the ground below, so what is carried on is the climb (`a.rise`, `a.climb`), never the height itself. A vehicle rises and falls in steps, so its height is only blended.
- Turning by key or stick isn't guessed. `turnAhead` does the part of a turn that falls after the last tick, and the next tick does what is left (`turnTime`). A view that is guessed swings back when the stick is let go.
- On planned treads and in a climb the view keeps to the ticks, because the boots must stand exactly on the edge. `a.ahead` changes over within ten ticks.
- Look-ahead work (`surveyAhead` in alpine.js) runs after the frame through `surveyLater`: a browser shows a picture only when the frame's work is over. Don't add spare work inside the frame.
- Left to wait on purpose, because one button does two things: L1 and R1 act on release, R3 waits 110 ms, L3 in the air acts on release (a hold is the slam), and X with something in hand sets it down after the double-tap time.
- Measure: `node source/bench-input.mjs [another build's public folder]`. Test: `node source/test-glide.mjs`.
