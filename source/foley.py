"""The sound bank of builds 216 to 337. Today chop, mine, dig, timber and
the footsteps (earth, snow, sand, rock, plank, splash) come from it.

It overwrites public/audio/foley.mp3 and foley.js. Run source/sound-model.py on
the newer WAV files after it to put the rest back.

python3 source/foley.py MINETEST_GAME_MODS SFX_KIT_SOUNDS

The first folder is mods/ from Minetest Game (Ubuntu minetest-data 5.6.1).
The second is sounds/ from the npm package @fastmotion/sfx. Sources, authors
and licences are in public/audio/CREDITS.md. Use only CC0 and CC BY files.
Needs numpy and FFmpeg with libmp3lame. The output is deterministic.
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

SR = 44100
rng = np.random.default_rng(212)
MT, KIT = map(Path, sys.argv[1:3])
OUT = Path(__file__).resolve().parent.parent / 'public' / 'audio'


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         check=True, capture_output=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float)
    x = x - x.mean()
    # Recordings carry different amounts of silence. Contact must be immediate.
    first = np.argmax(np.abs(x) > .04 * np.abs(x).max())
    return x[max(0, first - int(.002 * SR)):] / np.abs(x).max()


def mt(mod, name): return load(MT / mod / 'sounds' / f'{mod}_{name}.ogg')
def kit(name): return load(KIT / f'{name}.flac')
def n(seconds): return int(seconds * SR)
def noise(seconds): return rng.standard_normal(n(seconds))


def band(x, low=0, high=0, order=2):
    """Zero-phase Butterworth-shaped filter."""
    f = np.fft.rfftfreq(len(x) * 2, 1 / SR)
    g = np.ones(len(f))
    if low: g /= np.sqrt(1 + (low / np.maximum(f, 1e-3)) ** (2 * order))
    if high: g /= np.sqrt(1 + (f / high) ** (2 * order))
    return np.fft.irfft(np.fft.rfft(x, len(x) * 2) * g)[:len(x)]


def pitch(x, ratio): return np.interp(np.arange(0, len(x) - 1, ratio), np.arange(len(x)), x)


def fade(x, seconds, release=None):
    """Cut to a length with a click-free tail."""
    x = x[:n(seconds)].copy()
    r = min(len(x), n(release or seconds * .35))
    x[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2
    a = n(.0008)
    x[:a] *= np.linspace(0, 1, a)
    return x


def decay(seconds, tau): return np.exp(-np.arange(n(seconds)) / SR / tau)


def thump(hz, end, seconds, tau):
    """The body of an impact: a damped mode that falls slightly in pitch."""
    t = np.arange(n(seconds)) / SR
    f = end + (hz - end) * np.exp(-t / (tau * .5))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * decay(seconds, tau) * np.minimum(1, t / .003)


def mix(*parts):
    """(signal, gain[, delay in seconds]) layers on one timeline."""
    size = max(len(p[0]) + n(p[2] if len(p) > 2 else 0) for p in parts)
    out = np.zeros(size)
    for p in parts:
        at = n(p[2]) if len(p) > 2 else 0
        out[at:at + len(p[0])] += p[0] * p[1]
    return out


def loop(x, seconds, overlap=.8):
    """Equal-power join of the tail onto the head."""
    size, o = n(seconds), n(overlap)
    assert len(x) >= size + o
    y = x[:size].copy()
    u = np.linspace(0, np.pi / 2, o)
    y[:o] = y[:o] * np.sin(u) + x[size:size + o] * np.cos(u)
    return y


def even(x, window=.5, strength=.7):
    """Level a recording that loops so no single event marks the period."""
    k = n(window)
    e = np.sqrt(np.convolve(np.pad(x ** 2, k, mode='wrap'), np.hanning(k) / np.hanning(k).sum(), 'same')[k:-k])
    return x * (e.mean() / np.maximum(e, e.mean() * .2)) ** strength


clips = {}
chops = [mt('default', f'dig_choppy.{i}') for i in (1, 2, 3)]
snap = mt('default', 'dig_snappy')
breaks = [mt('default', f'tool_breaks.{i}') for i in (1, 2, 3)]
hard = [mt('default', f'hard_footstep.{i}') for i in (1, 2, 3)]
sand = [mt('default', f'sand_footstep.{i}') for i in (1, 2, 3)]
dig = [mt('default', f'gravel_dig.{i}') for i in (1, 2)]
dug = [mt('default', f'gravel_dug.{i}') for i in (1, 2, 3)]
pick = [mt('default', f'dig_cracky.{i}') for i in (1, 2, 3)]
# These takes open with a faint drip. Start where the foot meets the water.
water = [w[max(0, np.argmax(np.abs(w) > .3) - n(.02)):] for w in (mt('default', f'water_footstep.{i}') for i in (1, 2, 3))]
fire = mt('fire', 'small')
blast = mt('tnt', 'explode')
wood = kit('foley/foley-wood-touch')

# Axe work. A trunk answers with a short low mode under the recorded bite.
def thck(i, hz, weight=1):
    """One dry, earthy blow: a bite, a short thud, and the grain letting go.

    Everything is over in a fifth of a second. A longer tail, a second knock
    or loose brightness above 4 kHz stops it reading as an axe in green wood.
    """
    bite = band(pitch(chops[i % 3], .9 + .035 * i), 90, 3600)
    bite = bite * np.exp(-np.arange(len(bite)) / SR / (.034 * weight))
    edge = band(noise(.03), 1300, 3800) * decay(.03, .0032)
    grain = band(noise(.05), 700, 2300) * decay(.05, .007)
    return fade(mix((bite, 1), (edge, .22), (thump(hz * 1.25, hz, .22, .027 * weight), .62), (thump(hz * .62, hz * .52, .22, .036 * weight), .5 * weight),
                    (thump(hz * 2.3, hz * 2.15, .1, .013), .22), (grain, .16, .03)), .17 + .05 * weight, .07)
clips['chop'] = [thck(i, h) for i, h in enumerate((212, 228, 203, 236, 220))]
# The blow that goes all the way through is the same wood, only heavier.
clips['crack'] = [thck(i, h, 1.45) for i, h in enumerate((172, 184, 165))]
def fall(i):
    # Fibres part, boughs sweep the ground, then the trunk settles.
    parts = [(band(pitch(breaks[j % 3], .5 + .05 * j), 90, 2400), .5 / (1 + .2 * j), .06 * j + .03 * rng.random()) for j in range(5)]
    brush = band(noise(1.9), 500, 5200) * np.interp(np.arange(n(1.9)) / SR, [0, .12, .4, 1.9], [0, .30, .13, 0]) ** 1.15
    brush *= .55 + .45 * np.abs(band(noise(1.9), 0, 16)) / .02 * .4
    parts += [(np.clip(brush, -.8, .8), .55, .05), (thump(84, 38, 1.0, .19), 1.0, .04), (thump(58, 33, .7, .14), .5, .42),
              (band(pitch(dug[i], .5), 0, 900), .7, .05), (pitch(chops[i], .6), .4, .43)]
    return fade(mix(*parts), 1.9, .9)
clips['timber'] = [fall(0), fall(1)]

# Feet. Each surface has several takes so a walk never repeats one sample.
clips['snow'] = [fade(mt('default', f'snow_footstep.{i}'), .3) for i in range(1, 6)]
clips['sand'] = [fade(band(x, 90, 5200), .27) for x in sand]
clips['earth'] = [fade(mix((band(pitch(a, .8), 60, 1500), 1), (band(b, 1200, 5200), .22, .012), (thump(92, 62, .12, .025), .4)), .26)
                  for a, b in zip([dig[0], dig[1], dug[1], dug[2]], [sand[0], sand[1], sand[2], sand[0]])]
clips['rock'] = [fade(mix((band(h, 70, 6500), 1), (band(s, 2500), .12, .02)), .26) for h, s in zip(hard, sand)]
clips['plank'] = [fade(mix((band(h, 80, 2600), .7), (thump(168 + 9 * i, 142, .2, .04), .62), (thump(311 + 21 * i, 290, .12, .022), .25)), .26)
                  for i, h in enumerate(hard)]
clips['splash'] = [fade(w, .62, .4) for w in water]
clips['stroke'] = [fade(band(pitch(w, .72), 0, 3400), 1.0, .7) for w in water]
clips['land'] = [fade(mix((band(pitch(h, .7), 0, 2600), .8), (band(d, 0, 2400), .6, .012), (thump(88, 46, .3, .06), .9)), .42) for h, d in zip(hard, dug)]

# Ground work and tools.
# A steel pick rings for an instant, the stone cracks, and the ground takes the
# weight. The ring must die fast: a sustained one turns into a chime.
def steel(hz, tau):
    return mix(*[(thump(hz * r, hz * r, .3, tau / r ** .5), g) for r, g in ((1, 1), (1.51, .6), (2.27, .45), (3.13, .2))])
def rubble(seconds, count, low):
    """Loose pieces landing, large ones first, slowing as they settle."""
    parts = [(np.zeros(n(seconds)), 1)]
    for j in range(count):
        at = seconds * .72 * ((j + rng.random() * .7) / count) ** 1.25
        piece = band(pitch((dug + dig)[rng.integers(0, 5)], rng.uniform(.5, .95)), 110, low)[:n(.16)]
        parts.append((fade(piece, .16, .1), rng.uniform(.4, 1) * (1 - .7 * at / seconds), at))
    return mix(*parts)
def strike(i, weight=1):
    p = band(pitch(pick[i % 3], .74 + .05 * i), 140, 6000)
    return mix((p, 1), (steel(1870 + 130 * i, .011), .13), (thump(205 + 11 * i, 150, .2, .024 * weight), .58 * weight),
               (thump(395 + 20 * i, 350, .1, .014), .35), (rubble(.26, 4, 3800), .16, .045))
clips['mine'] = [fade(strike(i), .32, .16) for i in range(5)]
clips['ore'] = [fade(mix((strike(i), .8), (steel(1240 + 170 * i, .055), .15)), .38, .2) for i in range(3)]
clips['shatter'] = [fade(mix((strike(i, 1.6), 1), (band(pitch(breaks[i], .4), 120, 2200)[:n(.35)], .3, .02), (rubble(.95, 13, 3200), .55, .06),
                             (thump(82, 50, .4, .07), .7, .03)), 1.05, .5) for i in range(3)]
# Soil is dull and heavy. Broken rock keeps its grit.
clips['dig'] = [fade(mix((band(pitch(d, .82), 150, 2300), 1), (band(sand[j % 3], 300, 2600), .22, .02), (thump(178, 112, .18, .03), .34)), .3, .16)
                for j, d in enumerate(dig + dug)]
clips['digrock'] = [fade(mix((band(pitch(d, .88), 170, 4000), 1), (band(pitch(pick[j % 3], .7), 150, 4500), .5), (thump(190, 130, .14, .024), .3)), .3, .15)
                    for j, d in enumerate(dig + dug)]
clips['stone'] = [fade(p, .28) for p in pick]
knock = band(pitch(wood, .72), 90, 5000)
clips['joint'] = [fade(mix((band(pitch(chops[i], .85), 90, 3200), .6), (knock, .7), (thump(212 + 17 * i, 186, .16, .028), .5), (knock, .4, .075)), .3) for i in range(2)]
clips['pickup'] = [fade(mix((kit('foley/foley-fabric-touch'), .5), (knock, .8, .03), (pitch(wood, 1.12), .35, .085)), .32)]
# Only the low air of a heavy head. Cloth and swish recordings sound like paper.
def whoosh(top):
    t = np.arange(n(.3)) / SR
    return fade(band(noise(.3), 130, top) * np.sin(np.pi * np.minimum(1, t / .3) ** 1.5) ** 2, .3, .1)
clips['swing'] = [whoosh(h) for h in (520, 610)]
clips['sling'] = [fade(mix((band(pitch(snap, 1.3), 300), .6), (band(kit('swishes-and-zips/swish-hard'), 500), .7, .015), (thump(190, 120, .09, .02), .5)), .4)]
clips['bolt'] = [fade(kit('mechanical/mechanical-lock-heavy'), .42)]
clips['latch'] = [fade(kit('mechanical/mechanical-latch-heavy'), .19)]
report = band(noise(.05), 900) * decay(.05, .006) * .35
clips['rifle'] = [fade(mix((report, 1), (band(pitch(blast, 1.45), 70) * decay(len(blast) / 1.45 / SR + 1, .16)[:len(pitch(blast, 1.45))], .9),
                           (band(pitch(blast, .9), 0, 900)[:n(.9)] * decay(.9, .3), .22, .11)), .95, .6)]
clips['spark'] = [fade(fire[n(at):], d) for at, d in ((.05, .4), (1.3, .5), (2.6, .35), (3.9, .5), (5.1, .4))]
def drop(hz):
    # A drip is a tiny impact, then an air bubble that rings as it closes.
    t = np.arange(n(.34)) / SR
    f = hz * (1 + .32 * (1 - np.exp(-t / .03)))
    bubble = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .032) * np.minimum(1, t / .002)
    return fade(mix((band(noise(.02), 2500) * decay(.02, .002) * .2, 1), (bubble, .8, .017), (pitch(bubble, 1.31), .25, .088)), .36)
clips['drip'] = [drop(h) for h in (870, 1040, 1230, 1460)]
struts = band(noise(.6), 700, 5000) * np.interp(np.arange(n(.6)) / SR, [0, .05, .6], [0, .1, 0])
clips['touchdown'] = [fade(mix((band(kit('cinematic-hits/cinematic-slam-big'), 30, 1800), .9), (band(dug[1], 0, 3000), .5, .02), (struts, 1, .1), (thump(74, 40, .5, .11), .8)), 1.1, .7)]

# Pressure waves. The game already delays, filters and pans by distance.
def rolling(seconds, attack, tau, high):
    env = np.minimum(1, np.arange(n(seconds)) / SR / attack) * decay(seconds, tau)
    slow = band(noise(seconds), 0, 5)
    return band(noise(seconds), 26, high) * env * np.clip(1 + .5 * slow / slow.std(), .15, 2.4) * .3
clips['boom'] = [fade(mix((blast, 1), (pitch(blast, .52), .8, .02), (rolling(3.2, .06, .75, 420), .9, .05), (band(dug[0], 0, 2600), .25, .42), (band(dug[2], 0, 2200), .2, .7)), 3.2, 1.6)]
clips['bigboom'] = [fade(mix((blast, .9), (pitch(blast, .36), 1, .03), (rolling(6, .12, 1.7, 260), 1.3, .08), (rolling(4.5, .6, 1.2, 620), .5, .5)), 6, 3)]
clips['thunder'] = [fade(mix((band(noise(.5), 200, 5200) * decay(.5, .07) * np.clip(np.abs(band(noise(.5), 0, 70)) * 14, 0, 1.6), .3 * near),
                             (band(pitch(blast, .5), 0, 1400), .5 * near, .03), (rolling(6.2, .2, 1.9, 210 + 190 * near), 1.2, .06),
                             (rolling(4.6, .4, 1.1, 330), .8, .9)), 6.2, 3) for near in (1, .3)]
clips['rumble'] = [fade(mix((rolling(3.4, .25, 1.0, 190), 1), (band(pitch(dug[1], .4), 0, 700), .3, .1)), 3.4, 1.8)]

# Beds that the mixer fades and filters. Their joins are inaudible.
stream = mt('env_sounds', 'water.1')[:n(5.2)]
other = mt('env_sounds', 'water.3')[:n(5.2)]
bed = even(loop(stream, 4.2) + .8 * loop(other, 4.2))
clips['stream'] = [bed]
def rainfall(seconds):
    # Rain on soil and leaves is thousands of tiny, unpitched taps. A drop
    # modelled as a ringing tone sounds like dripping into a puddle.
    size = n(seconds + 1)
    def patter(rate, length, low, high, spread):
        hits = np.zeros(size)
        count = int(rate * (seconds + 1))
        np.add.at(hits, rng.integers(0, size, count), rng.lognormal(0, spread, count))
        k = n(length)
        env = np.convolve(hits, np.exp(-np.arange(k) / (k / 5)))[:size]
        x = band(rng.standard_normal(size) * env, low, high, 1)
        return x / x.std()
    # Distant drops blur into a wash. Nearer ones are sparser and duller.
    wash = band(rng.standard_normal(size), 350, 3600, 1)
    return wash / wash.std() + .75 * patter(5200, .004, 1100, 7000, .5) + .4 * patter(420, .009, 350, 2600, .45)
clips['rain'] = [loop(band(rainfall(5), 160, 5600, 1), 5)]
clips['fire'] = [even(loop(band(mt('fire', 'small'), 170, 7000), 5.4), .4, .35)]
LOOPS = {'stream', 'rain', 'fire'}

# Loudest 400 ms after K weighting, in dB. Footsteps sit well under tools,
# tools under blasts. The mixer's own ceiling is a second line of defence.
TARGET = dict(chop=-26, crack=-25, timber=-22, snow=-35, sand=-37, earth=-37, rock=-36, plank=-34, splash=-32, stroke=-31, land=-27,
              dig=-29, digrock=-28, mine=-25, ore=-25, shatter=-24, stone=-33, joint=-31, pickup=-34, swing=-42, sling=-31, bolt=-33, latch=-33, rifle=-22, spark=-40, drip=-38,
              touchdown=-24, boom=-19, bigboom=-18, thunder=-19, rumble=-22, stream=-20, rain=-20, fire=-20)
def loudness(x):
    x = np.concatenate([x, np.zeros(max(0, n(.4) - len(x)))])
    f = np.fft.rfftfreq(len(x), 1 / SR)
    z = np.exp(-2j * np.pi * f / 48000)
    h = (1.53512485958697 - 2.69169618940638 * z + 1.19839281085285 * z * z) / (1 - 1.69065929318241 * z + .73248077421585 * z * z)
    h *= (1 - 2 * z + z * z) / (1 - 1.99004745483398 * z + .99007225036621 * z * z)
    c = np.concatenate([[0], np.cumsum(np.fft.irfft(np.fft.rfft(x) * h, len(x)) ** 2)])
    # Two equal speakers add 3 dB to one.
    return -.691 + 10 * np.log10(2 * (c[n(.4):] - c[:-n(.4)]).max() / n(.4))

GAP, GUARD = n(.09), n(.06)
# A lone pulse lets the loader cancel whatever delay a decoder adds.
tape, at, index = [np.zeros(n(.05)), np.array([.9]), np.zeros(n(.15))], n(.2) + 1, {}
for name, takes in clips.items():
    index[name] = []
    for x in takes:
        x = x / np.abs(x).max() * .8
        gain = 10 ** ((TARGET[name] - loudness(x)) / 20)
        body = np.concatenate([x[-GUARD:], x, x[:GUARD]]) if name in LOOPS else x
        start = at + (GUARD if name in LOOPS else 0)
        index[name].append([round((start - n(.05)) / SR, 5), round(len(x) / SR, 5), round(gain, 4)])
        tape += [body, np.zeros(GAP)]
        at += len(body) + GAP
tape = np.concatenate(tape)
OUT.mkdir(exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact',
                '-c:a', 'libmp3lame', '-b:a', '112k', str(OUT / 'foley.mp3')], input=tape.astype(np.float32).tobytes(), check=True)
(OUT / 'foley.js').write_text('// Generated by source/foley.py. Each take is [start, length, gain] in seconds.\nglobalThis.foleyBank='
                              + json.dumps({'version': 232, 'loops': sorted(LOOPS), 'takes': index}, separators=(',', ':')) + '\n')
print(f'{len(tape) / SR:.1f} s, {(OUT / "foley.mp3").stat().st_size / 1024:.0f} KB, {sum(map(len, clips.values()))} takes of {len(clips)} sounds')
for k, v in index.items(): print(k.ljust(10), ' '.join(f'{d:.2f}s x{g:.3f}' for _, d, g in v))
