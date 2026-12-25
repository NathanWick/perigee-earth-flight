"""Build public/audio/score.mp3 and score.js, the notes the music is played with.

python3 source/score-bank.py

Every sound is synthesized here, so there is nothing to credit. music.js
decides which note to play and when. The room is part of each note, which
keeps the game's own work to a handful of buffers. There is no piano:
a few bowed, blown and struck voices, a small choir and a soft harp.
Needs numpy and FFmpeg with libmp3lame. The output is deterministic.
"""
import json, subprocess
from pathlib import Path
import numpy as np

SR = 24000
rng = np.random.default_rng(327)
OUT = Path(__file__).resolve().parent.parent / 'public' / 'audio'
VERSION = 402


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


def body(f, peaks):
    """How a wooden box colours a string: broad resonances over a slope."""
    return .35 + sum(g * np.exp(-(np.log2(f / c) / w) ** 2) for c, w, g in peaks)


VIOLA = [(280, .5, 1), (560, .5, 1), (1150, .6, .9), (2300, .5, .5)]
CELLO = [(110, .5, .7), (210, .45, 1), (430, .5, 1), (900, .5, .75), (1900, .5, .4)]


def bowed(midi, seconds, attack, release, peaks, slope=.85, vibrato=.0035, onset=0, drift=.0011, top=5600, breath=.02):
    """One bowed string: harmonics whose brightness follows the bow."""
    size, f0 = n(seconds), hz(midi)
    t = np.arange(size) / SR
    depth = vibrato * np.clip((t - onset) / .9, 0, 1)
    f = f0 * (1 + drift * wander(size, 3) + depth * np.sin(2 * np.pi * (5.1 + .35 * rng.random()) * t + 6.28 * rng.random()))
    phase = 2 * np.pi * np.cumsum(f) / SR
    env, x = swell(seconds, attack, release), np.zeros(size)
    for k in range(1, int(min(top, SR * .45) / f0) + 1):
        level = k ** -slope * body(k * f0, peaks) * np.exp(-(k * f0 / top) ** 2)
        x += level * env ** (1 + .11 * k) * np.sin(k * phase + 6.28 * rng.random())
    hair = band(rng.standard_normal(size), 700, 3400) * env
    x /= np.abs(x).max()
    return x + breath * hair


def section(midi, seconds, attack, release, players=7, peaks=VIOLA, **how):
    """Several players at once, a few cents apart, spread over the stage."""
    out = np.zeros((2, n(seconds)))
    for i in range(players):
        cents = rng.normal(0, 5)
        side = .5 + .42 * (2 * i / max(1, players - 1) - 1)
        late = n(.12 * rng.random())
        x = np.roll(bowed(midi + cents / 100, seconds, attack * rng.uniform(.8, 1.2), release, peaks, **how), late)
        x[:late] = 0
        out += np.sqrt([[1 - side], [side]]) * x
    return out


def drone(midi, seconds):
    """Low basses holding a fifth. Never still, never quite a chord."""
    a = section(midi, seconds, 3, 5, 4, CELLO, slope=1.1, vibrato=.001, top=1500, breath=.008)
    b = section(midi + 7, seconds, 4, 5, 3, CELLO, slope=1.35, vibrato=.001, top=1100, breath=.004)
    return a + .5 * b


def tremolo(midi, seconds):
    """Short nervous bow strokes, each player at a pace of their own."""
    size, out = n(seconds), np.zeros((2, n(seconds)))
    t = np.arange(size) / SR
    for i in range(6):
        x = bowed(midi + rng.normal(0, .06), seconds, .9, 1.6, VIOLA, slope=1.05, vibrato=0, top=4200, breath=.07)
        beat = np.cumsum(11.5 + rng.normal(0, .6) + .7 * wander(size, 3)) / SR + rng.random()
        stroke = .25 + .75 * np.abs(np.sin(np.pi * beat)) ** .7
        side = .12 + .76 * i / 5
        out += np.sqrt([[1 - side], [side]]) * x * stroke * (1 + .12 * wander(size, 2))
    return out


def glass(midi, seconds):
    """A bow near the bridge: high partials that beat against each other."""
    size, f0 = n(seconds), hz(midi)
    t, out = np.arange(size) / SR, np.zeros((2, n(seconds)))
    for ratio, level in ((1, 1), (1.0065, .8), (1.498, .3), (2.01, .2), (2.93, .07)):
        p = 2 * np.pi * np.cumsum(f0 * ratio * (1 + .0012 * wander(size, 5))) / SR
        side = rng.uniform(.2, .8)
        out += level * np.sqrt([[1 - side], [side]]) * np.sin(p) * (1 + .3 * wander(size, 3))
    air = band(rng.standard_normal(size), f0 * .8, f0 * 3)
    return (out + .12 * air / air.std()) * swell(seconds, 2.6, 3)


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


def stroke(midi):
    """One short, dry bow stroke low on the strings."""
    t = np.arange(n(.6)) / SR
    x = section(midi, .6, .02, .3, 5, CELLO, slope=1, vibrato=0, top=2600, breath=.12)
    return x * np.exp(-t / .13)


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


def flute(midi, seconds):
    """One wooden flute, near enough to hear the breath."""
    size, f0 = n(seconds), hz(midi)
    t = np.arange(size) / SR
    env = swell(seconds, .16, 1.1)
    f = f0 * (1 + .0012 * wander(size, 3) + .0032 * np.clip((t - .5) / .8, 0, 1) * np.sin(2 * np.pi * 4.8 * t))
    p = 2 * np.pi * np.cumsum(f) / SR
    x = sum(level * env ** k * np.sin(k * p + k) for k, level in ((1, 1), (2, .3), (3, .1), (4, .035)))
    air = band(rng.standard_normal(size), f0 * .9, f0 * 2.4)
    x = x + .07 * air / air.std() * (env + .8 * np.exp(-t / .07))
    return np.stack([.9 * x, x]) * (env + 0)


def horn(midi, seconds):
    """Two horns, round and far back. Louder also means brighter."""
    size, f0 = n(seconds), hz(midi)
    t, out = np.arange(size) / SR, np.zeros((2, n(seconds)))
    for i in range(2):
        env = swell(seconds, .2 + .05 * i, 1.2) * (.75 + .25 * np.exp(-t / .9))
        p = 2 * np.pi * np.cumsum(f0 * (1 + rng.normal(0, .0012) + .0011 * wander(size, 3))) / SR
        x = sum(np.exp(-k * f0 / 620) * env ** (1 + .28 * k) * np.sin(k * p + .5 * k) for k in range(1, 14))
        out += np.sqrt([[.38 + .24 * i], [.62 - .24 * i]]) * x
    return out


def harp(midi, seconds):
    """A string plucked with the soft of the finger."""
    size, f0 = n(seconds), hz(midi)
    t, x = np.arange(size) / SR, np.zeros(n(seconds))
    ring = 1.5 * (110 / f0) ** .3
    for k in range(1, int(min(4200, SR * .45) / f0) + 1):
        f = k * f0 * np.sqrt(1 + 6e-5 * k * k)
        x += np.sin(np.pi * k * .38) / k ** 1.25 * np.exp(-t / ring * (1 + .42 * (k - 1))) * np.sin(2 * np.pi * f * t)
    x += .02 * band(rng.standard_normal(size), 200, 1500) * np.exp(-t / .012)
    side = .35 + .3 * np.clip((midi - 40) / 40, 0, 1)
    return np.sqrt([[1 - side], [side]]) * x * np.minimum(1, t / .003)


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


def grumble(seconds):
    """A Titan far off, content, breathing low. It holds its note."""
    size = n(seconds)
    t = np.arange(size) / SR
    opening = np.interp(t, [0, 1.6, 3.2, seconds], [170, 430, 330, 130])
    out = np.zeros((2, size))
    for side in (.35, .65):
        d = rng.normal(0, .005)
        x = throat(size, [(65.4 * (1 + d), 65.4, 1), (66 * (1 - d), 65.7, .8), (32.7, 32.7, .7), (98, 98, .4)], opening)
        x *= 1 + .3 * np.sin(2 * np.pi * np.cumsum(13 + 2 * wander(size, 2)) / SR) + .16 * wander(size, 8)
        out += np.sqrt([[1 - side], [side]]) * x / x.std()
    return out * swell(seconds, 1.2, 2.8)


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


# name: [(midi, sound, seconds kept)]. A note is played up to five semitones
# from where it was made, so three of them cover the range of a section.
notes = {
    'strings': [(m, hall(section(m, 8.4, 2.4, 3.2)), 9.6) for m in (45, 54, 63)],
    'cello': [(m, hall(section(m, 4.4, .28, 1.4, 2, CELLO, onset=.5, vibrato=.0045), wet=.35), 5.4) for m in (53, 62)],
    'drone': [(36, hall(drone(36, 13), wet=.15), 13.5)],
    'tremolo': [(m, hall(tremolo(m, 5.4), wet=.2), 6.2) for m in (47, 56)],
    'glass': [(80, hall(glass(80, 7.5), wet=.5), 8.8)],
    'heart': [(36, hall(skin(92, 62, .9, .15, .3), wet=.12), 1.1)],
    'drum': [(36, hall(skin(110, 52, 2, .42, .9), wet=.25), 2.8)],
    'stroke': [(m, hall(stroke(m), wet=.14), 1.1) for m in (38, 45)],
    'tick': [(60, hall(escapement([(2350, .5, .011), (3620, .25, .007), (890, .5, .017)], .35), 1.2, .16), .8)],
    'tock': [(60, hall(escapement([(1720, .5, .013), (2790, .2, .008), (640, .6, .02)], .5), 1.2, .16), .8)],
    # A pocket watch, and the pendulum of a tower clock.
    'watch': [(60, hall(escapement([(3900, .3, .005), (5200, .15, .003), (1900, .2, .006)], .05), 1.2, .12), .5)],
    'clunk': [(60, hall(escapement([(310, .8, .05), (520, .4, .035), (860, .2, .02)], 1), 2.2, .3), 1.4)],
    'beast': [(35, hall(beast(7), 3.4, .3, 1500), 8.6)],
    'stone': [(33, hall(stone(6.6), 3.4, .3, 1500), 8.2)],
    'bell': [(43, hall(bell(8), 3.4, .25), 8.6)],
    'flute': [(m, hall(flute(m, 3.8), 3, .5), 5.2) for m in (68, 76)],
    'horn': [(m, hall(horn(m, 3.8), 3.2, .5, 2400), 5.2) for m in (45, 54, 63)],
    'harp': [(m, hall(harp(m, 3.4), 2.8, .35), 3.6) for m in (41, 50, 59, 67, 75)],
    'choir': [(m, hall(choir(m, 7), 3.4, .5), 8.2) for m in (55, 63)],
    'grumble': [(36, hall(grumble(6), 3.4, .3, 1200), 7.4)],
    'tread': [(33, hall(tread(4.4), 3.4, .3, 1200), 5.6)],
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
