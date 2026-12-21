# Trailer production files

These scripts record the game at a fixed frame step. They use an isolated Chromium context, route game requests to the local checkout, hide the HUD and adjust camera positions for each shot. The final exports are in the parent folder. Browser, driver, font and encoder versions can affect a new render.

Use a separate checkout of the **build-152** tag. The capture environment used Linux, Python 3, Playwright with Chromium at `/usr/bin/chromium`, NumPy, SciPy, FontTools, and FFmpeg with libass, libx264 and AAC. Run capture from the game checkout. The shot files contain top-level async steps for capture.py. Keep the footage in a fresh working copy of this folder.

```sh
film=/absolute/path/to/media/trailer
game=/absolute/path/to/game
cd "$game"
for shot in nature life build farm drive acts; do
  python3 "$film/capture.py" "$shot" || exit 1
done
python3 "$film/capture.py" launch orbit
cd "$film"
python3 score.py
mkdir -p fonts
python3 - "$game" <<'PY'
from fontTools.ttLib import TTFont
from pathlib import Path
import sys
for face in ['SpaceGrotesk_700Bold', 'DMMono_400Regular', 'Inter_400Regular']:
    font = TTFont(Path(sys.argv[1]) / 'public' / (face + '.woff'))
    font.flavor = None
    font.save('fonts/' + face + '.ttf')
PY
python3 assemble.py "$game"
ffmpeg -i exports/No-Mans-Craft-Trailer.mp4 -c:v libx264 -threads 3 -preset medium -crf 21 -maxrate 7400k -bufsize 10500k -pix_fmt yuv420p -c:a copy -movflags +faststart exports/No-Mans-Craft-Web.mp4
```

The archive keeps the edit decisions and generators. Intermediate captures, converted fonts and render caches can be regenerated. The scripts use configurable local paths and apply the final 1.8 dB audio reduction during assembly.
