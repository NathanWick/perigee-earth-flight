# How often a thing is updated

Everything that moves follows one rule: it is worked on again as soon as something on it could have moved by about two pixels. Distance, the zoom of the lens and the speed of the thing decide. What kind of thing it is never does.

`notice::wait(speed, distance)` in `source/notice.h` answers in seconds.

- `speed` is how fast its fastest visible part moves about its own middle, in metres a second. A resting animal is about .3 times its size, a walk about twice the walking speed, a wing far more.
- Nothing within 8 m of the eye waits. From there the wait grows from zero, so no step shows at the edge.
- Nothing that moves on the screen waits longer than .1 s. A caller can pass its own limits: floods and fires start at 600 m and stop at 4 s.
- A rifle sight or a camera zoom narrows the view, and the wait shrinks with it.

Scripts ask the same question through `alpine.notice(speed, away, near, most)`.

## Between two updates

Waiting must never look like stuttering, so the thing goes on along its path.

- An animal's place and heading continue at its last speed and turn. Hits, hunting and labels use that place too.
- Its finished triangles are kept by `notice::Skin` and placed for the camera and heading of every frame. Only the pose is up to .1 s old.
- Things that start together come due in different frames (`notice::due`).

These never wait: anything close, just hurt or startled, in the air, blown by wind, being looked at with a tool, talking, or steered by another player.

## Add a new kind of thing

```cpp
notice::Skin skin(id, look, foot, heading, notice::wait(speed, distance));
if(skin.held)skin.place();
else drawIt();
```

`look` is any number that changes when the drawing must be made anew at once, such as the level of detail, clothes or a held tool. When it suddenly moves faster, or the lens zooms in, it is drawn anew at once by itself. Leave out anything smaller than the drawing itself: a thing that is one stored mesh on the graphics chip gains nothing.

## Measure

- `node source/bench-notice.mjs` times the wildlife pass with and without the rule, frame by frame in one process.
- `noticeEnable(0)` turns the rule off, `noticeCount(0)` and `noticeCount(1)` count what was drawn anew and what was carried on.
- `node source/test-notice.mjs` checks the rule, that held animals stand where fresh ones would, and that nothing jumps.
