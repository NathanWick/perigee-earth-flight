"""Put generated WAV files into public/audio/foley.mp3 and foley.js.

python3 source/sound-model.py WAV_FOLDER VERSION

Files are named sound_1.wav, sound_2.wav (takes) or sound.wav (one take or a
loop). Sounds without a new file keep the takes they have in the bank now.
The clips come from OpenAI's Sound generation in ChatGPT. Prompts are in
docs/sound-prompts.md. Needs numpy and FFmpeg with libmp3lame.
"""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np

SR, FADE = 44100, .0015
SRC, VERSION = Path(sys.argv[1]), int(sys.argv[2])
OUT = Path(__file__).resolve().parent.parent / 'public' / 'audio'
# Longest take in seconds, and the loudest 400 ms after K weighting in dB.
# Footsteps sit well under tools, tools under blasts.
SPEC = dict(chop=(.34, -26), crack=(.45, -25), timber=(2.6, -22), snow=(.4, -35), sand=(.4, -37), earth=(.38, -37), rock=(.36, -36),
            plank=(.36, -34), splash=(.8, -32), stroke=(1.2, -31), land=(.55, -27), mine=(.5, -25), ore=(.6, -25), shatter=(1.3, -24),
            dig=(.45, -29), digrock=(.45, -28), stone=(.4, -33), joint=(.4, -31), pickup=(.4, -34), swing=(.35, -42), sling=(.4, -31),
            bolt=(.5, -33), latch=(.3, -33), rifle=(1.4, -22), spark=(.5, -40), drip=(.45, -38), touchdown=(1.4, -24), boom=(4.2, -19),
            bigboom=(7, -18), thunder=(7, -19), rumble=(4, -22), stream=(9, -20), rain=(9, -20), fire=(9, -20))
CALLS = dict(howl=6, roar=4, bugle=4, bark=.7, bleat=1.2, yelp=1.4, growl=2.4, grunt=.9, whinny=2.5, bellow=2.5, trumpet=2.4, hoot=3, shriek=1.7,
             whistle=2, quack=.6, honk=.8, croak=1.2, chirr=1.2, meow=1.2, squawk=1, song=1.8, woof=.6)
# As loud as the made voices in wild-voices.js, which they replace.
SPEC.update({'call-' + k: (v, -18 if k in ('growl', 'grunt') else -14.5) for k, v in CALLS.items()})
SPEC.update({'loop-' + k: (6, -20) for k in ('breeze', 'gale', 'rush', 'roof', 'metal', 'leaves', 'hail', 'engine', 'tractor', 'electric', 'jet',
                                             'cabin', 'under', 'tyres')})
SPEC['treefall'] = (6.2, -23)
# Seconds from the start of a falling tree to its thud. camp.js starts it this early.
THUD = .9
LOOPS = {'stream', 'rain', 'fire'} | {k for k in SPEC if k.startswith('loop-')}
# Close microphones hear more hiss than an ear at head height. Corner in Hz.
SOFTER = dict(rain=4200, fire=7500, earth=3600, snow=5000, sand=4800, stream=6500, chop=4200, crack=2600, splash=7000, dig=2400,
              digrock=2600, stone=5000, ore=5000, shatter=5000, sling=4000, bolt=5500, latch=5000, spark=6500, treefall=5000,
              **{'loop-breeze': 3800, 'loop-roof': 2600, 'loop-metal': 3200, 'loop-leaves': 4500, 'loop-hail': 4500})
# Sand is all grain. Its thud belongs to firmer ground.
LEANER = dict(sand=170)
# These answer something seen, so the blow itself must come first.
SHARP = {'chop', 'crack', 'mine', 'ore', 'shatter', 'dig', 'digrock', 'stone', 'joint', 'land', 'earth', 'snow', 'sand', 'rock', 'plank',
         'latch', 'rifle', 'sling', 'boom', 'splash'}


def n(seconds): return int(seconds * SR)


def read(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def highpass(x, hz=28):
    f = np.fft.rfftfreq(len(x) * 2, 1 / SR)
    return np.fft.irfft(np.fft.rfft(x, len(x) * 2) / np.sqrt(1 + (hz / np.maximum(f, 1e-3)) ** 4))[:len(x)]


def soften(x, hz):
    f = np.fft.rfftfreq(len(x) * 2, 1 / SR)
    return np.fft.irfft(np.fft.rfft(x, len(x) * 2) / np.sqrt(1 + (f / hz) ** 2))[:len(x)]


def tame(x, crest):
    """Round off lone peaks, so one crackle does not set a bed's level."""
    top = crest * np.sqrt(np.mean(x ** 2))
    return top * np.tanh(x / top)


def shot(x, longest, sharp=False):
    """Start at the contact and stop where the tail has died away."""
    x = highpass(x)
    peak = np.abs(x).max()
    start = max(0, np.argmax(np.abs(x) > (.3 if sharp else .06) * peak) - n(.004))
    x = x[start:start + n(longest)].copy()
    level = np.sqrt(np.convolve(x ** 2, np.ones(n(.02)) / n(.02), 'same'))
    end = min(len(x), np.nonzero(level > .003 * level.max())[0][-1] + n(.03))
    x = x[:end]
    release = max(1, int(len(x) * .3))
    x[-release:] *= np.cos(np.linspace(0, np.pi / 2, release)) ** 2
    x[:n(FADE)] *= np.linspace(0, 1, n(FADE))
    return x


def fall(x, longest):
    """Leaves first, and the trunk lands at the same moment in every take."""
    x = highpass(x)
    power = np.convolve(soften(soften(x, 140), 140) ** 2, np.ones(n(.06)) / n(.06), 'same')
    at = int(np.argmax(power[:n(2.6)])) - n(THUD)
    x = np.concatenate([np.zeros(max(0, -at)), x[max(0, at):]])[:n(longest)]
    # The leaves are the sound. Hold the thud back and lift the long tail.
    k = np.hanning(n(.24))
    e = np.sqrt(np.convolve(x ** 2, k / k.sum(), 'same'))
    x = x * (e + .02 * e.max()) ** -.62
    x[:n(.12)] *= np.linspace(0, 1, n(.12))
    x[-n(2):] *= np.cos(np.linspace(0, np.pi / 2, n(2))) ** 2
    return x


def bed(x, longest, low=60, crest=6, overlap=1.2):
    """A loop with an equal-power join and no swell that marks its period."""
    x = highpass(x, low)
    x = x[n(.6):len(x) - n(.6)]
    size, o = min(n(longest), len(x) - n(overlap)), n(overlap)
    y, u = x[:size].copy(), np.linspace(0, np.pi / 2, o)
    y[:o] = y[:o] * np.sin(u) + x[size:size + o] * np.cos(u)
    k = n(.6)
    w = np.hanning(k) / np.hanning(k).sum()
    # The square of a loop is itself a loop, so filter it as one.
    power = np.fft.irfft(np.fft.rfft(y ** 2) * np.abs(np.fft.rfft(w, size)), size)
    e = np.sqrt(np.maximum(power, 1e-12))
    return tame(y * (e.mean() / np.maximum(e, e.mean() * .25)) ** .6, crest)


def loudness(x):
    x = np.concatenate([x, np.zeros(max(0, n(.4) - len(x)))])
    f = np.fft.rfftfreq(len(x), 1 / SR)
    z = np.exp(-2j * np.pi * f / 48000)
    h = (1.53512485958697 - 2.69169618940638 * z + 1.19839281085285 * z * z) / (1 - 1.69065929318241 * z + .73248077421585 * z * z)
    h *= (1 - 2 * z + z * z) / (1 - 1.99004745483398 * z + .99007225036621 * z * z)
    c = np.concatenate([[0], np.cumsum(np.fft.irfft(np.fft.rfft(x) * h, len(x)) ** 2)])
    # Two equal speakers add 3 dB to one.
    return -.691 + 10 * np.log10(2 * (c[n(.4):] - c[:-n(.4)]).max() / n(.4))


fresh = {}
for path in sorted(SRC.rglob('*.wav')):
    name = re.sub(r'_\d+$', '', path.stem)
    if name not in SPEC:
        sys.exit(f'Unknown sound: {path.name}')
    x = read(path)
    if name in SOFTER: x = soften(x, SOFTER[name])
    if name in LEANER: x = highpass(x, LEANER[name])
    # A campfire is its crackle: thin the rumble and keep the snaps.
    how = dict(low=190, crest=11) if name == 'fire' else {} if name in LOOPS or name == 'treefall' else dict(sharp=name in SHARP)
    fresh.setdefault(name, []).append((bed if name in LOOPS else fall if name == 'treefall' else shot)(x, SPEC[name][0], **how))

bank = json.loads((OUT / 'foley.js').read_text().split('foleyBank=')[1])
tape0 = read(OUT / 'foley.mp3')
origin = int(np.argmax(np.abs(tape0[:n(.2)])))
GAP, GUARD = n(.09), n(.06)
# A lone pulse lets the loader cancel whatever delay a decoder adds.
tape, at, index = [np.zeros(n(.05)), np.array([.9]), np.zeros(n(.15))], n(.2) + 1, {}
for name in SPEC:
    takes = fresh.get(name) or [tape0[origin + round(a * SR):][:round(b * SR)] for a, b, _ in bank['takes'].get(name, [])]
    if not takes: continue
    index[name] = []
    for x in takes:
        x = x / np.abs(x).max() * .8
        gain = min(1, 10 ** ((SPEC[name][1] - loudness(x)) / 20))
        body = np.concatenate([x[-GUARD:], x, x[:GUARD]]) if name in LOOPS else x
        start = at + (GUARD if name in LOOPS else 0)
        index[name].append([round((start - n(.05)) / SR, 5), round(len(x) / SR, 5), round(gain, 4)])
        tape += [body, np.zeros(GAP)]
        at += len(body) + GAP
tape = np.concatenate(tape)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact',
                '-c:a', 'libmp3lame', '-b:a', '112k', str(OUT / 'foley.mp3')], input=tape.astype(np.float32).tobytes(), check=True)
(OUT / 'foley.js').write_text('// Generated by source/sound-model.py. Each take is [start, length, gain] in seconds.\nglobalThis.foleyBank='
                              + json.dumps({'version': VERSION, 'loops': sorted(LOOPS & set(index)), 'takes': index}, separators=(',', ':')) + '\n')
print(f'{len(tape) / SR:.1f} s, {(OUT / "foley.mp3").stat().st_size / 1024:.0f} KB, new: {" ".join(fresh)}')
for k, v in index.items():
    if k in fresh: print(k.ljust(10), ' '.join(f'{d:.2f}s x{g:.3f}' for _, d, g in v))
