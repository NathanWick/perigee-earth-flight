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

## Extended edition

Keep the original renders above. Start the game server on localhost port 3000
and use Zig with the wasm32 target for the additional orbital pass.

```sh
extra="$out/cut2"
mkdir -p "$extra"
zig c++ -target wasm32-freestanding -fno-exceptions -fno-rtti -nostdlib -O3 \
  -mbulk-memory -ffast-math -fno-associative-math -Wl,--no-entry \
  -Wl,--export-memory -Wl,--strip-all -Wl,-z,stack-size=2097152 \
  source/trailer/orbit.cpp -o "$extra/eva.wasm"
python3 source/trailer/extra.py "$extra"
python3 source/trailer/flight.py "$extra" moon map
for shot in distance canal fight town craft ore storm look titan wheel duck buggy fly walk sculpt; do
  node source/trailer/feature.mjs "$extra/$shot" "$shot"
done
node source/trailer/feature.mjs "$extra/dig2" dig
python3 source/trailer/effects.py "$extra" dig
python3 source/trailer/effects.py "$extra" sculpt
python3 source/trailer/score.py "$out/feature.wav" --extended
python3 source/trailer/extended.py "$out"
```

The 2:10 web cut is feature.mp4. Add --master to the last command for a
1536 × 672 master. The orbital exit, sparring, duck gag and third-person
performances use scripted poses and cameras. The long river view advances
the flow solver and prints depth samples through 300 m downstream.
