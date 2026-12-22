# No Man’s Craft gameplay trailer

Run from the repository root with Node and sharp, Python 3 with Playwright,
NumPy and SciPy, Chromium at /usr/bin/chromium, Open Sans ExtraBold, and
FFmpeg with libass and libx264. Use a fresh output directory for each cut.

```sh
out=$(mktemp -d)
python3 source/trailer/cinema.py "$out"
for shot in god farm tree city; do
  node source/trailer/play.mjs "$out/$shot" "$shot"
done
for shot in water dig cave; do
  node source/trailer/play.mjs "$out/final$shot" "$shot"
done
node source/trailer/play.mjs "$out/cabin" build
python3 source/trailer/effects.py "$out" city
python3 source/trailer/score.py "$out/sound.wav"
python3 source/trailer/edit.py "$out"
echo "$out/No-Mans-Craft-Trailer.mp4"
```

The 76-second edit combines the Gamora short and orbital cameras with
isolated Earth engine renders. The native simulation handles the dam,
excavation, chopping, impacts and building damage. Tractor motion, crop
growth stages and timber assembly are staged through the game pose buffers.
The laser and plume passes reuse the browser renderer. Each shot runs in
its own disposable world. The cut compresses time and changes locations.
The final edit adds typography, color grading, music and sound effects.
