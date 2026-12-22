"""Render the 50 s short's original stereo soundtrack with Python, NumPy, SciPy and FFmpeg.

Run python3 source/gamora-sound.py from any directory. All instruments, voices,
foley and room responses are synthesized here, without a sample library.
"""
from pathlib import Path
from subprocess import run

import numpy as np
from scipy import ndimage, signal

SR = 44100
LENGTH = 50
ORBIT = 23
RNG = np.random.Generator(np.random.PCG64(172))
TAU = 2 * np.pi
mix = np.zeros((2, LENGTH * SR))
send = np.zeros_like(mix)


def opening_take(offset):
    """Recall a position in the original random stream, preserving the exact
    performances and impulse responses even as the later cues change.
    """
    RNG.bit_generator.state = np.random.PCG64(172).advance(offset).state


def time(seconds):
    return np.arange(round(SR * seconds)) / SR


def unit(x):
    return x / max(1e-10, np.sqrt(np.mean(x*x)))


def band(x, lo, hi):
    sos = signal.butter(2, [lo, hi], btype='bandpass', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def noise(t, lo, hi):
    return unit(band(RNG.standard_normal(len(t)), lo, hi))


def drift(t, rate):
    return np.interp(t*rate, np.arange(int(t[-1]*rate)+2), RNG.uniform(-1, 1, int(t[-1]*rate)+2))


def curve(t, *points):
    return np.interp(t, points[::2], points[1::2])


def hit(t, decay, attack=.001):
    return (1 - np.exp(-t/attack)) * np.exp(-t/decay)


def phase(hz):
    return TAU/SR*np.cumsum(hz)


def play(at, x, volume, pan=0, room=.24):
    """Pan from -1 to 1. Link the room return to the position of the dry source."""
    n = round(at*SR)
    src = x * volume
    fade = min(len(x)//2, 50)
    src[:fade] *= np.linspace(0, 1, fade)
    src[-fade:] *= np.linspace(1, 0, fade)
    for out, p in zip((0, 1), (1-pan, 1+pan)):
        region = slice(n, n+len(src))
        voice = (src*np.sqrt(p))[:len(mix[out, region])]
        mix[out, region] += voice
        send[out, region] += room*voice


def brush(at, duration, lo, hi, volume, pan=0, peak=.65, room=.20):
    t = time(duration)
    env = curve(t, 0, 0, duration*peak, 1, duration, 0)**1.6
    play(at, noise(t, lo, hi)*env*(1+.32*drift(t, 30)), volume, pan, room)


def thump(at, pitch, decay, volume, pan=0, room=.22):
    t = time(5*decay)
    p = phase(pitch*(1 + 1.6*np.exp(-t/(.19*decay)) + .2*np.exp(-t/decay)))
    body = np.sin(p) + .39*np.sin(2*p) + .23*np.sin(3.03*p)
    play(at, hit(t, decay, .003)*(body + .56*noise(t, pitch, 4*pitch)), volume, pan, room)


def strike(at, pitch, volume, pan, metal=False, decay=.064):
    """A contact transient excites different sets of resonant modes in wood and metal."""
    t = time(decay*6)
    ratios = (1, 1.51, 2.38, 3.96, 5.31, 6.18) if metal else (1, 1.97, 2.76, 4.39, 5.64, 8.72)
    body = sum(np.sin(TAU*t*pitch*r)*hit(t, decay/r**.52)/r**.54 for r in ratios)
    play(at, body + 1.15*noise(t, 570, 7800)*hit(t, .012), volume, pan)


def grit(at, span, volume, pan, grains):
    for _ in range(grains):
        offset = RNG.uniform(0, span)
        t = time(RNG.uniform(.018, .095))
        tone = noise(t, RNG.uniform(650, 2800), 7500)
        play(at+offset, hit(t, .009)*tone, volume*RNG.uniform(.3, 1), pan+RNG.uniform(-.12,.12))


def step(at, volume, pan, heavy=False, ramp=False):
    f = RNG.uniform(.91, 1.09)
    brush(at-.125, .175, 620, 4500, volume*.15, pan)
    thump(at, f*(48 if heavy else 92), .148 if heavy else .067, volume, pan)
    if ramp:
        strike(at+.006, f*224, volume*.60, pan, True, .135)
    else:
        grit(at, .145, volume*.235, pan, 15)
        brush(at, .265, 180, 2300, volume*.46, pan, .11)
    thump(at+.078, 123*f, .056, volume*.46, pan)


def string(at, duration, note, volume, pan, attack=.45, release=.50):
    """Detuned bowed voices with individual bow pressure and pitch wander."""
    t = time(duration)
    freq = 440*2**((note-69)/12)
    env = np.sin(curve(t, 0, 0, attack, 1, duration-release, 1, duration, 0)*np.pi/2)**2
    for side in (-1, 1):
        vibrato = .0027*np.sin(TAU*t*RNG.uniform(4.3, 5.8))
        p = phase(freq*(1 + .0022*side + .004*drift(t, 4) + vibrato))
        wave = sum(np.sin(k*p+RNG.uniform(0, TAU))/k**1.23 for k in range(1, 14))
        bow = unit(wave) + .053*noise(t, 1150, 4700)
        play(at, env*bow*(1+.19*drift(t, 3)), volume*.60, pan + .31*side, .51)


def bell(at, note, volume, pan):
    t = time(3.9)
    p = TAU*t*440*2**((note-69)/12)
    tone = sum(np.sin(r*p)*hit(t, .96/r**.76, .024)/r for r in (1, 1.004, 2.02, 2.75, 4.32))
    play(at, tone, volume, pan, .63)


def procession():
    # The minor second above D shadows the procession, breaking off before impact.
    for onset, end, notes, level in [
        (0, 5.9, [38, 45, 53], .029), (2.2, 5.1, [63], .013),
        (5.05, 8.6, [34, 41, 50, 57], .029), (7.35, 9.9, [40, 52], .016),
        (8.03, 11.55, [38, 45, 50, 53], .036), (9.38, 11.55, [69], .014),
        (11.35, 14.8, [62, 63], .011), (13.9, 17.84, [37, 44, 49], .035),
        (15.7, 17.85, [57, 63, 69], .026)
    ]:
        for i, note in enumerate(notes):
            string(onset, end-onset, note, level/(1+.19*i), (-1)**i*.29,
                   .65 if onset < 15 else .87, .105 if 13 < onset < 18 else .57)
    opening_take(15_653_324)
    for at, note, level in [(1.14, 69, .024), (3.63, 70, .018), (5.28, 65, .025),
                            (8.15, 62, .047), (11.64, 75, .021)]:
        bell(at, note, level, RNG.uniform(-.45, .45))
    opening_take(15_653_335)
    for at, note in [(6.51, 46), (7.23, 48), (7.59, 49), (8.02, 50), (8.74, 53),
                     (9.1, 57), (9.46, 62), (14.10, 49), (14.66, 49), (15.2, 52),
                     (15.68, 49), (16.09, 52), (16.47, 57), (16.81, 61), (17.1, 64), (17.36, 69)]:
        string(at, .42, note, .037, -.18, .045, .27)
    for at in (3.25, 5.48, 7.98, 9.58, 13.9, 14.78, 15.59, 16.29, 16.94, 17.42):
        thump(at, 43, .23, .097, room=.40)


def horn(at, duration, note, volume, pan):
    """Warm brass. The pitch settles and the higher partials bloom with pressure."""
    t = time(duration)
    pressure = curve(t/duration, 0, 0, .17, .81, .54, 1, .82, .89, 1, 0)
    pitch = 440*2**((note-69)/12)
    for side in (-1, 1):
        p = phase(pitch*(1 + side*.0019 + .002*drift(t, 6) - .03*np.exp(-t/.039)))
        dark = np.sin(p) + .67*np.sin(2*p) + .46*np.sin(3*p)
        bright = sum(np.sin(k*p)*np.exp(-((k*pitch-820)/675)**2) for k in range(4, 12))
        play(at, pressure*(dark + .32*pressure**2*bright), volume*.61, pan+.22*side, .56)


def flight_score():
    # Orbit opens the E-flat of the procession into an E natural. Pure,
    # slowly beating intervals give way to the orchestra as air returns.
    t = time(6.2)
    for i, note in enumerate([38, 45, 52, 62, 69]):
        p = TAU*t*440*2**((note-69)/12)
        cloud = np.sin(p)+.69*np.sin(1.003*p)+.31*np.sin(2.001*p)
        env = np.sin(curve(t, 0, 0, .86+.32*i, 1, 4, .77, 6.2, 0)*np.pi/2)**2
        play(ORBIT, env*cloud, .018/(1+.16*i), -.53+.25*i, .68)
    bell(23.19, 74, .027, -.32)
    bell(24.88, 81, .016, .40)

    # Four bars at 96 bpm over the river. The strings shorten as we
    # descend. Sustained brass carries the melody over the faster bows.
    bars = [
        (29, [31, 38, 47, 54, 62], [43, 50, 55, 59, 50, 55, 59, 62]),
        (31.5, [35, 42, 50, 57], [47, 54, 59, 62, 54, 59, 62, 66]),
        (34, [33, 45, 50, 54, 62], [45, 52, 57, 62, 54, 57, 62, 66]),
        (36.5, [40, 47, 50, 55, 59], [40, 47, 52, 55, 47, 52, 55, 59])
    ]
    for at, chord, pattern in bars:
        for i, note in enumerate(chord):
            string(at-.14, 2.91, note, .033/(1+.19*i), (-1)**i*.31, .39, .54)
        for i, note in enumerate(pattern):
            accent = [1, .48, .62, .83, .55, .46, .75, .54][i]
            string(at+i*.3125, .38, note, .043*accent, -.26, .042, .235)
        thump(at, 46, .25, .13, room=.44)
        thump(at+.9375, 69, .143, .068, -.31, .46)
        thump(at+1.875, 54, .173, .093, .28, .42)
    for at, length, note, level in [
        (26.1, 1.98, 50, .025), (27.92, 1.15, 57, .029),
        (29, 1.95, 59, .048), (30.825, .76, 57, .043), (31.44, 2.12, 54, .040),
        (33.33, .76, 57, .043), (33.92, 2.08, 62, .052), (35.82, .75, 61, .045),
        (36.44, 1.35, 59, .045), (37.69, 1.30, 64, .049),
        (39, 1.62, 62, .037), (40.5, 1.95, 61, .025), (46.47, 2.83, 62, .031)
    ]:
        horn(at, length, note, level, .14)

    # Lift into flight, then suspend the cadence through braking. Leave
    # room for the ramp and resolve to D major under the pilot's last steps.
    for start, end, notes, volume in [
        (26, 29.39, [38, 45, 52, 54, 69], .026),
        (38.81, 41.27, [33, 45, 52, 55, 62], .031),
        (40.54, 42.94, [33, 45, 52, 61], .023),
        (43.19, 47.12, [38, 45, 52, 57], .021),
        (46.19, 50, [38, 45, 54, 62, 69], .033)
    ]:
        for i, note in enumerate(notes):
            string(start, end-start, note, volume/(1+.17*i), (-1)**i*.25, .71, .63)
    for at, note, level in [(44.42, 62, .031), (46.64, 71, .033), (47.43, 69, .038),
                            (48.04, 66, .034), (48.77, 62, .051)]:
        bell(at, note, level, RNG.uniform(-.33, .33))


def troll():
    opening_take(16_933_199)
    for at, pan in [(0.31,-.5), (1.10,-.31), (1.98,-.18), (2.82,.01)]:
        step(at, .19, pan, True)
    # Grasp the staff, lift, grab the trophy and seat the peg.
    brush(3.35, 1, 180, 1230, .046, -.2)
    grit(3.96, .31, .034, -.21, 21)
    strike(4.13, 315, .109, -.18)
    strike(4.21, 234, .068, -.15)
    brush(4.22, .85, 370, 2400, .048, -.11, .31)
    brush(5.61, .77, 300, 2930, .043, .24)
    strike(6.18, 507, .11, .28)
    strike(6.26, 655, .066, .26)
    grit(6.24, .25, .02, .28, 9)
    brush(6.81, .94, 238, 1240, .039, .14)
    brush(7.68, .39, 240, 3700, .06)
    strike(8, 263, .234, -.07, decay=.114)
    strike(8.041, 429, .162, .04)
    thump(8.01, 121, .098, .148)
    brush(8.61, .96, 86, 640, .081)
    brush(8.73, .73, 570, 2070, .047)
    strike(9.62, 367, .086, .03)
    # Alternating glottal pulses, turbulent throat, transitioning from
    # closed mouth to open vowel, breaking back into a low growl.
    t = time(2.18)
    pitch = curve(t, 0, 52, .24, 68, .55, 109, .84, 97, 1.07, 112, 1.55, 88, 2.18, 44)
    p = phase(pitch*(1+.035*drift(t, 34)+.082*drift(t, 88)))
    pulses = (np.maximum(0, np.sin(p))**6)*(1+.56*np.cos(.5*p-.75))
    throat = np.tanh(1.7*pulses + .16*RNG.standard_normal(len(t)))
    throat *= 1+.36*np.sin(.31*p)+.28*drift(t, 73)
    jaw = curve(t, 0, 0, .28, .29, .52, 1, 1.31, .93, 1.83, .25, 2.18, 0)
    voice = unit(band(throat, 47, 212)) + .76*(1-jaw)*unit(band(throat, 230, 405))
    voice += jaw*(unit(band(throat, 480, 750)) + .59*unit(band(throat, 805, 1095)))
    voice += .26*unit(band(throat, 1450, 2710)) + .52*np.sin(.5*p)
    envelope = curve(t, 0, 0, .19, .41, .55, 1, .94, .76, 1.14, 1, 1.60, .85, 2.06, .21, 2.18, 0)
    play(9.19, envelope*np.tanh(.81*voice), .276, .015, .38)
    # Break the roar with an intake of breath. Leave space for the subtitles.
    brush(12.18, .34, 590, 2140, .05, -.12, .32)
    brush(12.25, .39, 210, 710, .042, -.12, .28)
    brush(13.14, .65, 478, 1790, .041, -.09, .28)
    for i, at in enumerate([15.02, 15.46, 15.86, 16.22, 16.62, 16.99, 17.36]):
        step(at, .165-.009*i, -.08+.124*i, True)


def meteor():
    opening_take(18_717_215)
    # The incoming fireball crosses from upper left, cutting to a breath
    # of near-silence ahead of the contact transient.
    t = time(3.92)
    speed = (t/3.92)**2
    p = phase(140+550*speed+4*drift(t, 18))
    howl = np.sin(p)+.38*np.sin(1.56*p)+.19*np.sin(3.14*p)
    roar = noise(t, 65, 380)+.54*noise(t, 650, 3650)+.39*howl
    play(13.93, roar*speed**2*curve(t, 3.862, 1, 3.92, 0), .151, -.81+speed, .045)
    # Sharp fracture, ground movement, expanding blast, then pressure tail.
    for at, pitch, gain, pan in [(18, 187, .46, 0), (18.039, 107, .31, -.4), (18.11, 227, .20, .48)]:
        strike(at, pitch, gain, pan, decay=.134)
    thump(18.007, 38, .61, .495, room=.24)
    thump(18.248, 57, .38, .28, .18)
    t = time(4.7)
    for side in (-.83, .83):
        blast = .27*noise(t, 1350, 8500)*hit(t, .12)
        blast += .44*noise(t, 160, 2200)*hit(t, .46, .034)
        blast += .60*noise(t, 43, 195)*hit(t, .94, .064)
        play(18, blast*(1+.43*drift(t, 13)), .325, side, .18)
        # Earth rolls under a rising hiss of smoke. Keep the bed active
        # right up to the cut, with embers snapping above the low rumble.
        ash = noise(t, 40, 123) + .49*noise(t, 221, 1060) + .22*noise(t, 1370, 4710)
        pressure = curve(t, 0, 0, .67, 1, 1.7, .61, 2.83, .38, 3.3, .51, 4.7, .31)
        play(18.3, ash*pressure*(1+.47*drift(t, 6)), .068, side, .31)
        grit(18.65, 3.8, .038, side, 74)
        grit(20.55, 2.30, .019, side, 46)
    # Large fragments return in staggered clusters. Each one fractures
    # on contact, skips, then sheds a short cascade of gravel.
    for at, pitch, level, pan in [
        (18.47, 67, .185, -.54), (18.78, 103, .144, .44), (19.09, 85, .16, -.28),
        (19.64, 52, .19, .15), (20.13, 97, .083, .71), (20.74, 70, .096, -.65),
        (21.48, 60, .125, .28), (22.39, 112, .067, -.39)
    ]:
        thump(at, pitch, .114, level, pan, .39)
        for delay, gain in [(0, 1), (.067, .44), (.164, .24)]:
            f = pitch*RNG.uniform(1.6, 3.9)
            s = time(.34)
            stone = noise(s, f, 1.8*f)*hit(s, .053) + .74*noise(s, 450, 3990)*hit(s, .021)
            play(at+delay, stone, level*gain, pan, .37)
        grit(at, .41, level*.24, pan, 19)
    t = time(ORBIT-18.57)
    play(18.57, np.sin(TAU*(1853*t-6*t*t))*hit(t, 1.15, .29), .013, 0, .45)


def descent():
    # A single continuous drive tone from orbit to shutdown. The air
    # entering the intakes, and hence the broadband roar, starts at 26.
    t = ORBIT + time(21.5)
    hz = curve(t, 23, 73, 25.2, 73.7, 26, 81, 28.7, 163, 29.4, 131, 31, 124, 33.9, 149,
               34.3, 111, 36.1, 135, 37.3, 127, 39, 151, 40, 94, 41.9, 73, 43, 67, 44.5, 35)
    p = phase(hz*(1+.004*drift(t, 11)))
    fan = np.sin(p)+.42*np.sin(2.01*p)+.22*np.sin(5.16*p)+.14*np.sin(7.45*p)
    throttle = curve(t, 23, 0, 23.52, .26, 25.7, .39, 28.6, .92, 29.4, .61, 33.8, .78,
                     34, 1, 35.7, .86, 38.8, 1, 39.9, .72, 42.8, .92, 43.24, .23, 44.5, 0)
    path = (23, -.23, 26, .04, 29, .23, 33.92, -.25, 34.1, 0, 39, 0, 43, -.19)
    play(ORBIT, throttle*fan, .044, curve(t, *path), .12)

    t = 26 + time(17.45)
    thrust = curve(t, 26, 0, 27, .3, 28.66, 1, 29.33, .39, 32, .51, 33.81, .67, 34.1, .94,
                   34.8, .73, 37.5, .62, 38.8, .86, 39.44, 1, 41.45, .56, 42.89, .77, 43.45, 0)
    jet = noise(t, 49, 225)+.54*noise(t, 212, 735)+.16*noise(t, 780, 4400)
    play(26, jet*thrust*(1+.22*drift(t, 27)), .093, curve(t, *path), .15)
    for side in (-.75, .75):
        # Re-entry heat and flutter, accelerated banks of air and river spray.
        brush(26.1, 3.47, 390, 3530, .054, side, .73, .09)
        grit(27.25, 1.76, .023, side, 43)
        brush(29.02, 5.27, 153, 1230, .032, side, .87)
        brush(33.91, 5.84, 635, 3680, .031, side, .36)
        brush(38.9, 3.64, 74, 850, .061, side, .16)
        brush(41.13, 2.49, 271, 2400, .045, side, .66)
        grit(42.03, 1.64, .017, side, 39)
    for at, side in [(30.23, .54), (32.29, -.55), (34.36, .66), (35.73, -.77), (37.69, .72)]:
        brush(at, 1.15, 107, 580, .068, side, .55)
        brush(at+.18, .75, 655, 4250, .035, side, .46)
    # The braking burn engages with a descending second turbine.
    t = time(3.91)
    p = phase(81 + 155*np.exp(-t/.85) + 3*drift(t, 11))
    reverse = np.sin(p)+.53*np.sin(3.07*p)+.24*np.sin(7.44*p)
    play(39, reverse*hit(t, 1.13, .114), .071, .18)
    thump(39, 46, .38, .154, room=.38)


def landing():
    thump(43, 54, .24, .26, -.13)
    strike(43, 164, .166, .14, True, .29)
    strike(43.08, 287, .091, -.29, True, .21)
    # The canopy vents and latches before the stairs finish unfolding.
    brush(43.06, .72, 1220, 5500, .067, -.27, .14)
    t = time(.69)
    p = phase(curve(t, 0, 165, .15, 230, .55, 217, .69, 135)+2*drift(t, 12))
    play(43.1, (np.sin(p)+.31*np.sin(4.1*p))*np.sin(np.pi*t/.69), .032, -.21)
    strike(43.79, 377, .068, -.19, True, .10)
    t = time(.91)
    p = phase(curve(t, 0, 89, .18, 141, .75, 136, .91, 74)+1.7*drift(t, 17))
    servo = np.sin(p)+.45*np.sin(p*3.89)+.27*np.sin(p*9.7)+.50*noise(t, 440, 1450)
    play(43.34, servo*curve(t, 0, 0, .14, 1, .78, 1, .91, 0), .049, -.17)
    strike(44.215, 196, .104, -.19, True, .22)
    thump(44.25, 69, .10, .122, -.21)
    for side in (-.77, .77):
        brush(42.84, 7.16, 105, 825, .018, side, .53)
        grit(44.7, 4.85, .012, side, 24)
    # Ten quick contacts on the stairs, then seven on loose soil. Match
    # the pilot's foot plants, including the change of stride at 46.70.
    for i in range(10):
        step(44.25+.245*i, .067+.003*i+.006*(-1)**i, -.18+.02*i, ramp=True)
    for i in range(7):
        step(46.70+.35*i, .122+.012*(-1)**i, .052*(-1)**i)
    grit(48.83, .31, .024, .08, 13)


def master():
    # Clear the reflection field at the hard cut so no crater tail follows
    # the ship into orbit. The short edge fades suppress digital clicks.
    opening_take(24_426_271)
    t = time(2.54)
    for i in range(2):
        impulse = noise(t, 125, 4640)*hit(t, .41, .057)
        impulse[:round(.024*SR)] = 0
        impulse /= np.sqrt(np.sum(impulse**2))
        impulse[round((.065+.013*i)*SR)] += .41
        impulse[round((.125-.009*i)*SR)] += .31
        wet = .83*send[i]+.34*send[1-i]
        for region in (slice(None, ORBIT*SR), slice(ORBIT*SR, None)):
            dry = mix[i, region]
            dry += signal.oaconvolve(wet[region], impulse)[:len(dry)]
            dry[:] = band(dry, 30, 17600)
    # Cut the reflection tail too for a moment of stillness before the strike.
    mix[:] *= curve(time(LENGTH), 17.78, 1, 17.855, .07, 17.997, .07, 18, 1,
                    ORBIT-.012, 1, ORBIT, 0, ORBIT+.03, 1)
    # Stereo-linked compression. Round off the briefest overshoots so a
    # single splintering transient won't pull down the whole first blast.
    power = ndimage.uniform_filter1d(np.mean(mix**2, axis=0), int(.112*SR))
    gain = (1+np.maximum(0, power)/.135**2)**-.28
    stereo = mix * (1.53*gain)
    stereo = np.sign(stereo) * (np.minimum(.53, np.abs(stereo)) +
             .50*np.tanh(np.maximum(0, np.abs(stereo)-.53)/.50))
    peak = ndimage.maximum_filter1d(np.max(np.abs(stereo), axis=0), int(.13*SR))
    limit = ndimage.uniform_filter1d(.78/np.maximum(.78, peak), int(.11*SR))
    return stereo*limit*curve(time(LENGTH), 0, 0, .16, 1, 49.11, 1, LENGTH, 0)


if __name__ == '__main__':
    for position in (-.87, .87):
        brush(0, 18, 103, 925, .019, position, .32)
        brush(0, 18, 1240, 3930, .005, position, .66)
    procession()
    troll()
    meteor()
    flight_score()
    descent()
    landing()
    track = master()
    assert np.isfinite(track).all() and np.max(np.abs(track)) < .79
    out = Path(__file__).resolve().parents[1] / 'public' / 'gamora.mp3'
    run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2',
         '-i', '-', '-codec:a', 'libmp3lame', '-b:a', '160k', str(out)],
        input=track.T.astype('<f4').tobytes(), check=True)
