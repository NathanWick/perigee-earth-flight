"""Close the seam of the cloud map (red channel of earth.webp) at the date line.

fields.py draws the clouds on a flat sheet, so its left and right edges never
matched and the clouds stopped along a straight line at longitude 180. Lay an
unbroken piece of the same latitudes over the line and join it along the most
similar path on either side. A soft blend would leave a pale, blurred band.

Run it once on a map that fields.py has just written. It then leaves a closed
map alone. Afterwards: python3 source/weather-field.py, node source/mobile-maps.mjs
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

path = Path(__file__).resolve().parents[1] / 'public/earth.webp'
HALF, KEEP, FEATHER = 420, 40, 5

def jump(red):
    "How much more neighbours differ across the line than next to it."
    r = red.astype('float32')
    usual = (np.abs(r[:, 1] - r[:, 0]).mean() + np.abs(r[:, -1] - r[:, -2]).mean()) / 2
    return np.abs(r[:, 0] - r[:, -1]).mean() / usual

def cut(cost):
    "The cheapest path from top to bottom, up to two columns aside in each row."
    h, w = cost.shape
    total, steps = cost.copy(), np.zeros((h, w), 'int8')
    for y in range(1, h):
        above = np.pad(total[y - 1], 2, constant_values=1e9)
        options = np.stack([above[2 + k:2 + k + w] + .4 * abs(k) for k in range(-2, 3)])
        best = options.argmin(0)
        steps[y] = best - 2
        total[y] += options[best, np.arange(w)]
    x = int(total[-1].argmin())
    line = np.zeros(h, int)
    for y in range(h - 1, -1, -1):
        line[y] = x
        x = min(w - 1, max(0, x + int(steps[y, x])))
    return line, float(total[-1].min()) / h

def soft(a, r):
    return np.asarray(Image.fromarray(a.astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype('float32')

def close(red):
    h, w = red.shape
    ring = np.roll(red, HALF, 1)[:, :2 * HALF].astype('float32')
    blurred, whole, span = soft(ring, 3), soft(red, 3), HALF - KEEP
    best = None
    for at in range(HALF, w - 3 * HALF, 64):
        for lift in (-48, 0, 48):
            other = np.roll(whole, lift, 0)[:, at:at + 2 * HALF]
            gap = np.abs(blurred - other)
            # Judge on a coarse copy, then find the real path once.
            rough = gap[::8, ::4]
            score = cut(rough[:, :span // 4])[1] + cut(rough[:, -(span // 4):])[1]
            if best is None or score < best[0]: best = (score, at, lift, gap)
    _, at, lift, gap = best
    piece = np.roll(red, lift, 0)[:, at:at + 2 * HALF].astype('float32')
    left, right = cut(gap[:, :span])[0], 2 * HALF - span + cut(gap[:, -span:])[0]
    x = np.arange(2 * HALF)[None]
    share = np.clip((x - left[:, None]) / FEATHER + .5, 0, 1) * np.clip((right[:, None] - x) / FEATHER + .5, 0, 1)
    out = np.roll(red, HALF, 1).astype('float32')
    out[:, :2 * HALF] = ring * (1 - share) + piece * share
    return np.roll(np.clip(out + .5, 0, 255).astype('uint8'), -HALF, 1)

if __name__ == '__main__':
    image = np.asarray(Image.open(path).convert('RGB')).copy()
    before = jump(image[..., 0])
    if before < 4:
        print(f'Closed already, {before:.2f} times the usual difference')
    else:
        image[..., 0] = close(image[..., 0])
        Image.fromarray(image).save(path, quality=93, method=4)
        after = jump(np.asarray(Image.open(path).convert('RGB'))[..., 0])
        print(f'Date line: {before:.1f} to {after:.2f} times the usual difference')
