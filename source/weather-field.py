"""Repack the game's scalar simulation channels for the surface sky mesh.

The flight shader reads these same channels directly at higher resolution.
Store only filtered coverage and water/lighting/tower samples here.
"""
from pathlib import Path
from PIL import Image

assets = Path(__file__).resolve().parents[1] / 'public'
def levels(name, w, h, channels):
    with Image.open(assets / (name + '.webp')) as data:
        return data.convert(channels).resize((w,h),Image.Resampling.BOX).tobytes() if channels == 'RGB' else data.getchannel(channels).resize((w,h),Image.Resampling.BOX).tobytes()

(assets / 'weather-field.bin').write_bytes(
    levels('earth',512,256,'R') + levels('basin',384,256,'R') +
    levels('vapor',256,256,'RGB'))
