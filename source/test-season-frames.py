"""Check a fixed-camera capture made by bench-continuity.py --seasons.

Run with the two altitudes 15000000 1000000, --xy 1800000 1180000,
default lighting date, and --frames 1. Pass the output directory here.
"""
import json
from pathlib import Path
import sys

from PIL import Image, ImageStat

folder = Path(sys.argv[1])
run = json.loads((folder / 'data.json').read_text())
assert run['xy'] == [1800000, 1180000]
assert run['setup']['size'] == [960, 540]
frames = {}
for index, row in enumerate(run['rows']):
    path = folder / f"{index:02d}-{row['h']:g}m-{row['date']}.png"
    with Image.open(path) as frame:
        frames[row['h'], row['date']] = frame.convert('RGB')


def series(height, box):
    return [ImageStat.Stat(frames[height, date].crop(box)).mean
            for date in ('07-15', '11-01', '01-15', '05-15')]


# The fixed sunlight test separates a redward shift in the temperate
# canopy from a white snowpack. Check nearby ocean pixels independently.
summer, fall, winter, spring = series(15000000, (476, 270, 512, 296))
assert summer[1] - summer[0] > 15
assert fall[0] - fall[1] > 0 and fall[2] < summer[2] + 25
assert min(winter) > 150 and winter[2] > fall[2] + 65
assert spring[1] - spring[0] > 12 and spring[2] < winter[2] - 65
for channel in zip(*series(15000000, (523, 285, 540, 310))):
    assert max(channel) - min(channel) < 5
for height, box in [(15000000, (462, 220, 505, 244)), (1000000, (476, 270, 512, 296))]:
    summer, fall, winter, spring = series(height, box)
    assert winter[2] > max(summer[2], spring[2]) + 55
print('Temperate autumn, polar snow, spring thaw and ocean control passed')

# Optional companion capture from the disposable regional edit flight.
landscapes = folder.parent / 'landscapes'
if (landscapes / 'data.json').exists():
    scenes = json.loads((landscapes / 'data.json').read_text())['rows']
    samples = {}
    for row, path in zip(scenes, sorted(landscapes.glob('*.png')), strict=True):
        with Image.open(path) as image:
            samples[row['scene']] = ImageStat.Stat(image.crop((440,415,511,490))).mean
    assert samples['forest'][1] - samples['burn'][1] > 15
    assert max(abs(a-b) for a,b in zip(samples['burn'], samples['return'])) < 5
    print('Regional burn survived the orbital round-trip')
