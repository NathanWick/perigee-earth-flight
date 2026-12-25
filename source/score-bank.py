"""Build public/audio/score.mp3 and score.js, the notes the music is played with.

python3 source/score-bank.py

Synthesized here, but for the recordings under the Titans' voices, which come
from foley.mp3 and are credited in CREDITS.md. music.js
decides which note to play and when. The room is part of each note, which
keeps the game's own work to a handful of buffers. There are no
instruments with a tune: clocks, Titans, wind, and drums and throats for space.
Needs numpy and FFmpeg with libmp3lame. The output is deterministic.
"""
import json, re, subprocess
from pathlib import Path
import numpy as np

SR = 24000
rng = np.random.default_rng(327)
OUT = Path(__file__).resolve().parent.parent / 'public' / 'audio'
VERSION = 405


def n(seconds): return int(seconds * SR)
def hz(midi): return 440 * 2 ** ((midi - 69) / 12)


def band(x, low=0, high=0, order=2):
    """Zero-phase Butterworth-shaped filter."""
    size = 2 * len(x)
    f = np.fft.rfftfreq(size, 1 / SR)
    g = np.ones(len(f))
    if low: g /= np.sqrt(1 + (low / np.maximum(f, 1e-3)) ** (2 * order))
    if high: g /= np.sqrt(1 + (f / high) ** (2 * order))
    return np.fft.irfft(np.fft.rfft(x, size) * g, size)[:len(x)]


def wander(size, rate):
    """A slow random line of unit spread, the unsteadiness of a hand."""
    knots = rng.standard_normal(int(size / SR * rate) + 4)
    x = np.interp(np.arange(size) / SR * rate, np.arange(len(knots)), knots)
    return x / x.std()


def swell(seconds, attack, release):
    t = np.arange(n(seconds)) / SR
    rise = np.sin(np.pi / 2 * np.clip(t / attack, 0, 1)) ** 2
    return rise * np.cos(np.pi / 2 * np.clip((t - seconds + release) / release, 0, 1)) ** 2


def skin(high, low, seconds, tau, slap):
    """A felt beater on a wide drum: the pitch falls as the skin settles."""
    t = np.arange(n(seconds)) / SR
    x = np.zeros(len(t))
    # The upper modes are what a small speaker can still carry.
    for ratio, level, damp in ((1, 1, 1), (1.59, .7, .7), (2.14, .55, .55), (2.65, .4, .45), (3.6, .22, .3)):
        f = ratio * (low + (high - low) * np.exp(-t / .05))
        x += level * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / tau / damp)
    x += slap * band(rng.standard_normal(len(t)), 90, 700) * np.exp(-t / .035)
    return np.stack([x, x]) * np.minimum(1, t / .004)


def escapement(modes, thud):
    """One beat of an old wall clock: a pallet lands on a brass tooth, and
    the wooden case answers."""
    t = np.arange(n(.22)) / SR
    x = .5 * band(rng.standard_normal(len(t)), 1200, 6000) * np.exp(-t / .0016)
    for f, level, tau in modes:
        x += level * np.sin(2 * np.pi * f * t + rng.random()) * np.exp(-t / tau)
    x += thud * np.sin(2 * np.pi * 205 * t) * np.exp(-t / .022)
    return np.stack([x, x]) * np.minimum(1, t / .0006)


def glide(size, start, end, seconds):
    """Phase of a tone that slides from one frequency to another."""
    t = np.arange(size) / SR
    return 2 * np.pi * np.cumsum(start * (end / start) ** np.clip(t / seconds, 0, 1)) / SR


def throat(size, tones, opening):
    """Rough low tones through a throat that opens and shuts: `opening` is
    how high it lets them through, in Hz, over time."""
    x = np.zeros(size)
    for start, end, level in tones:
        p = glide(size, start, end, size / SR)
        for k in range(1, 26):
            x += level / k ** .8 / (1 + (k * start / opening) ** 3) * np.sin(k * p + 6.28 * rng.random())
    return x


# The deep sounds follow the voices of the Titans in giants.js: the beast
# that lows, stone that grinds, the great bell, and one of their footsteps.
# Their upper partials are stronger here, so that a small speaker has them.

def beast(seconds):
    size = n(seconds)
    t = np.arange(size) / SR
    opening = np.interp(t, [0, 1.7, 3, seconds], [170, 760, 520, 140])
    out = np.zeros((2, size))
    for side in (.3, .7):
        d = rng.normal(0, .008)
        x = throat(size, [(63 * (1 + d), 34, 1), (64.6 * (1 - d), 34.7, .9), (95, 50, .5)], opening)
        x *= 1 + .22 * wander(size, 9)
        air = band(rng.standard_normal(size), 90, 420)
        out += np.sqrt([[1 - side], [side]]) * (x / x.std() + .35 * air / air.std())
    return out * swell(seconds, .8, 4)


def stone(seconds):
    size = n(seconds)
    t = np.arange(size) / SR
    x = throat(size, [(55, 46, 1), (56.7, 47.4, 1), (27.5, 23, .5)], np.interp(t, [0, 3, seconds], [260, 620, 160]))
    # It sticks and slips, slower and slower.
    slip = np.abs(np.sin(glide(size, 7, 2.5, seconds) / 2)) ** 3
    out = np.zeros((2, size))
    for c in range(2):
        grit = band(rng.standard_normal(size), 130, 900) * (.15 + slip)
        out[c] = x / x.std() * (.6 + .4 * slip) + .55 * grit / grit.std()
    return out * swell(seconds, 1.3, 3.6)


def bell(seconds):
    t = np.arange(n(seconds)) / SR
    out = np.zeros((2, len(t)))
    for f, level, tau in ((49, .8, 4), (98, 1, 3.2), (117.6, .55, 2.4), (147, .4, 1.9), (196, .5, 1.5), (261, .25, 1), (392, .2, .7), (530, .1, .4)):
        for c in range(2):
            out[c] += level * np.sin(2 * np.pi * f * (1 + (c - .5) * .0016) * t + rng.random()) * np.exp(-t / tau)
    out += .5 * band(rng.standard_normal(len(t)), 100, 900) * np.exp(-t / .03)
    return out * np.minimum(1, t / .006)


def tread(seconds):
    """The ground gives, then the far hillsides answer."""
    size = n(seconds)
    t = np.arange(size) / SR
    hit = np.sin(glide(size, 58, 27, 1.2)) * np.exp(-t / .5) + .8 * np.sin(glide(size, 130, 52, .5)) * np.exp(-t / .28)
    out = np.zeros((2, size))
    for c in range(2):
        earth = band(rng.standard_normal(size), 60, 480)
        dry = hit + (.5 * earth / earth.std()) * (np.exp(-t / .12) + .3 * np.exp(-t / .8))
        out[c] = dry
        for late, level in ((.83, .3), (1.9, .16)):
            echo = band(dry, 0, 320)
            at = n(late + .05 * c)
            out[c, at:] += level * echo[:size - at]
    return out * np.minimum(1, t / .008)


def choir(midi, seconds):
    """People humming with open mouths, no word and no single voice."""
    size, out = n(seconds), np.zeros((2, n(seconds)))
    t = np.arange(size) / SR
    for i in range(9):
        f0 = hz(midi + rng.normal(0, .07))
        f = f0 * (1 + .002 * wander(size, 3) + .005 * np.sin(2 * np.pi * rng.uniform(4.6, 5.6) * t + 6 * rng.random()))
        p, x = 2 * np.pi * np.cumsum(f) / SR, np.zeros(size)
        for k in range(1, int(3600 / f0)):
            vowel = np.exp(-(np.log2(k * f0 / 430) / .7) ** 2) + .32 * np.exp(-(np.log2(k * f0 / 860) / .4) ** 2) + .06 * np.exp(-(np.log2(k * f0 / 2600) / .3) ** 2)
            x += vowel / k ** .5 * np.sin(k * p + 6.28 * rng.random())
        side = .1 + .1 * i
        out += np.sqrt([[1 - side], [side]]) * x
    return out * swell(seconds, 1.6, 2.4)


def hall(x, seconds=2.6, wet=.3, bright=3200):
    """A large, dark room. Late echoes are duller than early ones."""
    size = n(seconds)
    t, tail = np.arange(size) / SR, x.shape[1] + size
    out = np.zeros((2, tail))
    for c in range(2):
        ir = band(rng.standard_normal(size), 140, bright, 1) * np.exp(-t / (seconds * .19))
        late = band(rng.standard_normal(size), 90, 1100, 1) * np.exp(-t / (seconds * .3)) * .8
        ir = (ir + late) * np.minimum(1, t / .03)
        ir /= np.sqrt((ir ** 2).sum())
        both = .8 * x[c] + .2 * x[1 - c]
        out[c] = np.fft.irfft(np.fft.rfft(both, 2 * tail) * np.fft.rfft(ir, 2 * tail), 2 * tail)[:tail] * wet
        out[c, :x.shape[1]] += x[c]
    return out


# What a Titan says in the game. This is `voice` in public/giants.js, step by
# step, with the same recordings under it, because Nathan likes that sound.

FOLEY = np.frombuffer(subprocess.run(
    ['ffmpeg', '-loglevel', 'error', '-i', OUT / 'foley.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'],
    capture_output=True, check=True).stdout, np.float32)
EFFECTS = json.loads(re.search(r'foleyBank=(\{.*\})', (OUT / 'foley.js').read_text()).group(1))['takes']


def effect(name, pitch):
    start, length = EFFECTS[name][0][:2]
    x = FOLEY[n(start):n(start + length)]
    return np.interp(np.arange(0, len(x), pitch), np.arange(len(x)), x)


def lowpass(x, cutoff, q=10 ** (2.2 / 20)):
    """The game's own filter, with a cutoff that moves."""
    w = 2 * np.pi * cutoff / SR
    alpha, c = np.sin(w) / (2 * q), np.cos(w)
    b, a1, a2 = [(v / (1 + alpha)).tolist() for v in ((1 - c) / 2, -2 * c, 1 - alpha)]
    y, x1, x2, y1, y2 = [], 0., 0., 0., 0.
    for i, v in enumerate(x.tolist()):
        o = b[i] * (v + 2 * x1 + x2) - a1[i] * y1 - a2[i] * y2
        x1, x2, y1, y2 = v, x1, o, y1
        y.append(o)
    return np.array(y)


def titan(beast):
    size = n(7.4)
    t, x = np.arange(size) / SR, np.zeros(size)
    tones = ((63, 34, .04, .9), (64.6, 34.7, .04, .9), (95, 50, .04, .9)) if beast else ((37, 31, .07, 1.4), (38.1, 31.8, .07, 1.4))
    long = 6.2 if beast else 6.4
    for start, end, level, attack in tones:
        saw = 2 * ((np.cumsum(start * (end / start) ** (t / long)) / SR + rng.random()) % 1) - 1
        x += saw * np.interp(t, [0, attack, long * .45], [0, level, level]) * (1e-4) ** np.clip((t - long * .45) / (long * .55), 0, 1)
    if beast:
        roll = effect('thunder', .6)[:size]
        x[:len(roll)] += .15 * roll
        x = lowpass(x, np.interp(t, [0, 1.7, 6], [150, 520, 120]))
    else:
        x = lowpass(x, np.interp(t, [0, 3], [210, 330]))
        for name, pitch, level in (('rumble', .6, .25), ('shatter', .26, .1)):
            e = effect(name, pitch)[:size]
            x[:len(e)] += level * e
    x *= np.clip((7.4 - t) / 1.2, 0, 1) / np.abs(x).max()
    # Some upper partials, so that a laptop speaker carries it too.
    x += .22 * band(np.tanh(3 * x), 140, 900)
    return np.stack([x, np.roll(x, n(.011))])


def bed(seconds):
    """The dark under everything: a few deep tones that never quite agree."""
    size = n(seconds)
    t = np.arange(size) / SR
    x = sum(level * np.sin(2 * np.pi * f * t + rng.random()) * (1 + .25 * wander(size, .6))
            for f, level in ((36.7, 1), (55, .9), (55.25, .5), (73.6, .7), (110.2, .3), (146.8, .12)))
    return np.stack([x, x]) * swell(seconds, 3.5, 4)


def air(seconds):
    """Wind through something very large."""
    size = n(seconds)
    return np.stack([band(rng.standard_normal(size), 180, 700) * (1 + .5 * wander(size, .6)) for _ in range(2)]) * swell(seconds, 3.5, 4)


def soft_tick(modes, thud, side=.5):
    """A clock behind a curtain. The tooth still lands, without its edge."""
    x = escapement([(f * rng.uniform(.99, 1.01), level, tau) for f, level, tau in modes], thud)
    x = np.stack([band(c, 0, 2100, 1) for c in x])
    x *= np.minimum(1, np.arange(x.shape[1]) / SR / .0025)
    return x * np.sqrt([[2 * (1 - side)], [2 * side]])


TICK = [(1480, .5, .014), (2350, .16, .008), (760, .6, .022)]
TOCK = [(1130, .5, .017), (1720, .16, .01), (540, .65, .026)]


def chant(midi, seconds, whistle):
    """Four throats on one low note, their mouths slowly opening."""
    size, out = n(seconds), np.zeros((2, n(seconds)))
    t = np.arange(size) / SR
    for v in range(4):
        f0 = hz(midi + rng.normal(0, .05))
        p = 2 * np.pi * np.cumsum(f0 * (1 + .003 * wander(size, 4))) / SR
        mouth = np.interp(t, [0, seconds * .4, seconds], [330, 620 + 80 * v, 360])
        tongue = np.interp(t, [0, seconds * .3, seconds * .65, seconds], [900, 1500, 1150, 900])
        x = np.zeros(size)
        for k in range(1, 34):
            f = k * hz(midi)
            x += np.sin(k * p + 6.28 * rng.random()) * (np.exp(-((f - mouth) / 150) ** 2) + .3 * np.exp(-((f - 140) / 90) ** 2) + whistle * .5 * np.exp(-((f - tongue) / 70) ** 2))
        x *= 1 + .25 * np.sin(2 * np.pi * np.cumsum(23 + 2 * wander(size, 3)) / SR)
        side = .2 + .2 * v
        out += np.sqrt([[1 - side], [side]]) * x
    return out * swell(seconds, .7, 1.4)


def wood(f):
    t = np.arange(n(.12)) / SR
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / .014) + .3 * np.sin(5.2 * np.pi * f * t) * np.exp(-t / .006)
    return np.stack([x, x]) * np.minimum(1, t / .002)


# name: [(midi, sound, seconds kept)]. A note is played up to five semitones
# from where it was made. Where several takes share one pitch, any may sound.
notes = {
    'titan': [(36, hall(titan(True), 3.6, .35, 1800), 8.8)],
    'giant': [(36, hall(titan(False), 3.6, .35, 1800), 8.8)],
    'bed': [(38, bed(14), 14)],
    'air': [(60, hall(air(11), wet=.3), 12)],
    'tick': [(60, hall(soft_tick(TICK, .4), 1.8, .4, 2600), 1) for _ in range(3)],
    'tock': [(60, hall(soft_tick(TOCK, .5), 1.8, .4, 2600), 1) for _ in range(3)],
    # A pocket watch, and the pendulum of a tower clock.
    'watch': [(60, hall(soft_tick([(2600, .3, .007), (3300, .1, .004), (1500, .35, .009)], .06, .3), 1.4, .3, 2600), .7) for _ in range(2)],
    'clunk': [(60, hall(soft_tick([(310, .8, .05), (520, .4, .035), (860, .2, .02)], 1, .7), 2.2, .35), 1.4)],
    'tread': [(33, hall(tread(4.4), 3.4, .3, 1200), 5.6)],
    'beast': [(35, hall(beast(7), 3.4, .3, 1500), 8.6)],
    'stone': [(33, hall(stone(6.6), 3.4, .3, 1500), 8.2)],
    'bell': [(43, hall(bell(8), 3.4, .25), 8.6)],
    # Older than people: skins, wood and throats, for the space between worlds.
    'big': [(36, hall(skin(95, 44, 2.4, .55, .8), 3.4, .35), 3.2)],
    'mid': [(36, hall(skin(170, 95, 1.2, .2, .7), 2.6, .25), 1.5)],
    'hand': [(60, hall(skin(290, 190, .6, .09, .6), 2.2, .25), .9)],
    'wood': [(60, hall(wood(f), 2.4, .4, 2600), 1) for f in (880, 720)],
    'chant': [(m, hall(chant(m, 5.4, h), 3.4, .5), 6.6) for m, h in ((37, .7), (50, .3))],
    'choir': [(50, hall(choir(50, 6.5), 3.4, .5), 7.8)],
}

bank, at, takes = [np.zeros((2, n(.1)))], .1, {}
for name, made in notes.items():
    takes[name] = []
    for midi, x, keep in made:
        x = x[:, :n(keep)]
        end = np.cos(np.linspace(0, np.pi / 2, n(min(1.2, keep * .3)))) ** 2
        x[:, -len(end):] *= end
        # The same loudness for every note, measured where it is loudest.
        power = np.convolve((band(x[0], 60) ** 2 + band(x[1], 60) ** 2) / 2, np.ones(n(.3)) / n(.3), 'same').max()
        x = x * (.1 / np.sqrt(power))
        peak = np.abs(x).max()
        if peak > .8: x *= .8 / peak
        # A quiet lead-in keeps a decoder's delay from clipping the attack.
        bank += [x, np.zeros((2, n(.12)))]
        takes[name].append([midi, round(at, 4), round(x.shape[1] / SR, 4)])
        at += x.shape[1] / SR + .12
out = np.concatenate(bank, 1)
OUT.mkdir(exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1',
                '-c:a', 'libmp3lame', '-b:a', '80k', str(OUT / 'score.mp3')], input=out.T.astype('<f4').tobytes(), check=True)
(OUT / 'score.js').write_text('// Generated by source/score-bank.py. Each note is [MIDI pitch, start, length] in seconds.\nglobalThis.scoreBank='
                              + json.dumps({'version': VERSION, 'rate': SR, 'takes': takes}, separators=(',', ':')) + '\n')
print(f'{at:.1f} s, {(OUT / "score.mp3").stat().st_size // 1024} KB, peak {np.abs(out).max():.2f}')
