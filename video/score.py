"""The film's score and sounds. Every sound is made here, from nothing: struck bone, dripping blood, a heart,
torn paper, a rubber stamp, and blood heard through a vessel wall. No samples.
The grid is 120 beats a minute, a bar is 2 s, and every hit sits on a time in CUES, which the picture shares.
Run from this folder: uv run --with numpy --with scipy python score.py"""
import json, subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, sosfiltfilt

R, TOTAL = 48000, 44.0
rng = np.random.default_rng(11)
CUES = json.load(open("cues.json"))

# ---- tools

def secs(d): return np.arange(int(d * R)) / R
def db(v): return 10 ** (v / 20)
def filt(x, kind, f, order=2): return sosfilt(butter(order, f, kind, fs=R, output="sos"), x, axis=0)
def noise(d): return rng.standard_normal(int(d * R))
def sweep(freq): return np.sin(2 * np.pi * np.cumsum(freq) / R)
def fade(x, a=.002, b=.01):
    x = x.copy(); i, j = max(1, int(a * R)), max(1, int(b * R)); s = (-1,) + (1,) * (x.ndim - 1)
    x[:i] *= np.linspace(0, 1, i).reshape(s); x[-j:] *= np.linspace(1, 0, j).reshape(s); return x
def unit(x): return x / (np.abs(x).max() + 1e-9)
def pan(x, p):
    a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.414 if x.ndim == 1 else x
def grit(x, k): return np.tanh(x * k) / np.tanh(k)

def note(n): return 440 * 2 ** ((n - 69) / 12)          # midi
E1, E2, E3, E4, E5 = 28, 40, 52, 64, 76                  # E, F, G, A, B, C, D: a dark scale

# ---- the instruments

def struck(f, d, soft=1.0, bright=1.0):
    """A bone, hit. A free bar rings at these odd multiples, which is why it sounds like bone and not like a bell."""
    t = secs(d); out = np.zeros(len(t))
    for k, (r, a, q) in enumerate([(1, 1, 1), (2.76, .62, .42), (5.40, .34, .2), (8.93, .2, .11), (13.3, .1, .07)]):
        if f * r < 17000: out += a * (bright ** k) * np.sin(2 * np.pi * f * r * t + k) * np.exp(-t / (d * .3 * q))
    tick = filt(noise(d), "bandpass", [2200, 9000]) * np.exp(-t / .0035)
    return fade(unit(out) + .3 * soft * unit(tick), .0004)

def crack(d=.5, seed=3):
    """A bone, breaking: a rush of small snaps, then the shards."""
    r = np.random.default_rng(seed); out = np.zeros(int((d + .4) * R))
    for at in np.concatenate([[0], np.sort(r.exponential(.03, 26).cumsum() * .5)]):
        if at > d: continue
        s = struck(r.uniform(380, 2600), r.uniform(.03, .12), 2.2, 1.15) * np.exp(-at / .12) * r.uniform(.35, 1)
        i = int(at * R); out[i:i + len(s)] += s[:len(out) - i]
    t = secs(d + .4); body = sweep(150 * np.exp(-t / .03) + 62) * np.exp(-t / .07)
    snap = filt(noise(d + .4), "highpass", 1800) * np.exp(-t / .012)
    return grit(unit(out) + .9 * body + .8 * unit(snap), 1.6)

def drip(f, d=.28, wet=.5):
    """A drop, landing. The bubble under it shrinks, so its note climbs."""
    t = secs(d); up = f * (1 + .55 * (1 - np.exp(-t / .045)))
    x = sweep(up) * np.exp(-t / (d * .22)) * np.minimum(1, t / .002)
    echo = np.zeros(len(t)); k = int(.052 * R); echo[k:] = (sweep(up * 1.34) * np.exp(-t / (d * .13)))[:-k]
    return fade(x + wet * .5 * echo + .1 * filt(noise(d), "highpass", 5000) * np.exp(-t / .002), .0005)

def splat(d=.9):
    """A lot of blood, landing at once."""
    t = secs(d); n = noise(d); out = np.zeros(len(t))
    for lo, hi, q, a in [(60, 260, .1, 1.3), (300, 1400, .07, 1), (1400, 5200, .035, .7)]: out += a * unit(filt(n, "bandpass", [lo, hi])) * np.exp(-t / q)
    r = np.random.default_rng(5)
    for _ in range(38):
        at = r.exponential(.14) + .015; b = drip(r.uniform(350, 2100), r.uniform(.05, .13), .2) * r.uniform(.05, .3) * np.exp(-at / .35)
        i = int(at * R)
        if i + len(b) < len(out): out[i:i + len(b)] += b
    return fade(grit(out + 1.1 * sweep(88 * np.exp(-t / .05) + 40) * np.exp(-t / .13), 1.3))

def tear(d, up=True, seed=1):
    """Paper, torn: fibres giving way one by one, faster and faster."""
    r = np.random.default_rng(seed); t = secs(d); p = t / d if up else 1 - t / d
    rate = 90 + 1500 * p ** 2; snaps = (r.random(len(t)) < rate / R) * r.uniform(.3, 1, len(t))
    grain = np.convolve(snaps, np.exp(-np.arange(400) / 70), "same"); raw = noise(d) * (grain + .1 * p)
    lo, hi = filt(raw, "bandpass", [700, 2600]), filt(raw, "bandpass", [2600, 11000])
    return fade(unit(lo * (1 - p) + hi * (.35 + p)) * (p ** 1.6 if up else np.exp(-t / (d * .35))), .004, .004)

def stamp():
    """A rubber stamp: the thud, the desk under it, the paper."""
    t = secs(.8); thud = sweep(175 * np.exp(-t / .016) + 47) * np.exp(-t / .16)
    desk = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / q) for f, a, q in [(188, .6, .05), (331, .4, .035), (557, .28, .02), (911, .16, .012)])
    slap = unit(filt(noise(.8), "bandpass", [900, 7500])) * np.exp(-t / .011)
    return fade(grit(1.25 * thud + desk + .8 * slap, 2.2), .0004)

def heart(gain=1.0):
    """Lub, dub."""
    out = np.zeros(int(.62 * R))
    for at, f, a in [(0, 58, 1), (.235, 72, .62)]:
        t = secs(.3); b = sweep(f * .75 * np.exp(-t / .035) + f * .72) * np.exp(-t / .075) * np.minimum(1, t / .006)
        b += .35 * unit(filt(noise(.3), "lowpass", 190)) * np.exp(-t / .045); i = int(at * R); out[i:i + len(b)] += b * a
    return grit(out, 1.9) * gain

def kick():
    t = secs(.34); x = sweep(210 * np.exp(-t / .013) + 88 * np.exp(-t / .06) + 41) * np.exp(-t / .13)
    return fade(grit(1.5 * x + .32 * np.pad(struck(740, .05, 1.6), (0, len(t) - int(.05 * R))), 1.7), .0004)

def slap():
    """The snare: a page, slapped on a desk."""
    t = secs(.22); return fade(unit(filt(noise(.22), "bandpass", [700, 6500])) * (np.exp(-t / .018) + .28 * np.exp(-t / .06)) + .6 * np.pad(struck(330, .12, .5), (0, len(t) - int(.12 * R))), .0004)

def dust(d=.05, seed=0):
    """The hats: bone dust."""
    t = secs(d); return fade(unit(filt(np.random.default_rng(seed).standard_normal(len(t)), "highpass", 6800, 4)) * np.exp(-t / (d * .22)), .0004)

def key(seed):
    """A key on a keyboard, down and up. Made of bone too."""
    r = np.random.default_rng(seed); a = struck(r.uniform(1500, 2100), .03, 2.4, .9); b = struck(r.uniform(2500, 3300), .02, 2.0, .8) * .35
    out = np.zeros(int(.12 * R)); out[:len(a)] += a; i = int(r.uniform(.055, .075) * R); out[i:i + len(b)] += b; return out

def bass(f, d, open_=1.0):
    """Two rough saws and a sine under them, through a filter that shuts."""
    t = secs(d); saw = sum(2 * ((f * c * t + q) % 1) - 1 for c, q in [(1.003, .1), (.997, .6)]) / 2
    low, mid = filt(saw, "lowpass", 260), filt(saw, "bandpass", [180, 900 + 1500 * open_])
    x = .9 * low + .65 * mid * np.exp(-t / (.05 + .1 * open_))
    return fade(grit(x, 2.4) * .55 + .75 * np.sin(2 * np.pi * f * t), .004, .03)

def chord(notes, d, shut=900.0, wide=.007):
    """A swarm of saws. `shut` is where the filter closes."""
    t = secs(d); out = np.zeros((len(t), 2))
    for n in notes:
        for k, det in enumerate(np.linspace(-wide, wide, 5)):
            s = 2 * ((note(n) * (1 + det) * t + rng.random()) % 1) - 1; out += pan(s, (k - 2) * .45)
    return filt(out, "lowpass", shut, 2) / (len(notes) * 5)

def flow(d, beat=.5, f0=(180, 420), f1=(700, 1900), rise=True):
    """Blood, heard through the wall of a vessel, the way a doctor's Doppler hears it. It rushes on each beat."""
    t = secs(d); p = t / d if rise else np.zeros(len(t)); n = np.stack([noise(d), noise(d)], 1)
    a, b = filt(n, "bandpass", f0), filt(n, "bandpass", f1); a, b = a / a.std() * .2, b / b.std() * .2
    w = (t % beat) / beat; gate = np.exp(-((w - .16) / .11) ** 2) + .4 * np.exp(-((w - .5) / .14) ** 2) + .1
    return fade((a * (1 - .6 * p)[:, None] + b * (.15 + p)[:, None]) * gate[:, None], .05, .02)

# ---- the desk

buses = {k: np.zeros((int(TOTAL * R) + R * 4, 2)) for k in ("drum", "low", "band", "fx", "send")}
kicks = []
def lay(x, at, vol=0.0, p=0.0, bus="fx", send=None):
    x = pan(x, p) * db(vol); i = int(round(at * R)); buses[bus][i:i + len(x)] += x
    if send is not None: buses["send"][i:i + len(x)] += x * db(send)

BONE = [struck(note(n), .42) for n in range(52, 101)]
def bone(n, at, vol=-15, p=0.0, send=-9): lay(BONE[n - 52], at, vol, p, "band", send)
KICK, SLAP, STAMP, HEART = kick(), slap(), stamp(), heart()
def boom(at, vol=-3, send=-14): lay(KICK, at, vol, 0, "drum", send); kicks.append(at)

def groove(a, b, hats=True, slaps=True, low=True, riff=0, open_=.5):
    """Beats from a to b. The bass answers the kick, and the bones play over the top."""
    line = [None, 0, 0, None, None, 0, 0, None, None, 0, 1, None, None, 3, 1, 0]
    bones = [[12, None, None, 19, None, None, 15, None, 12, None, 13, None, None, 19, None, 15],
             [12, None, 24, None, None, 19, None, 20, None, None, 19, None, 15, None, 13, None]]
    for s in range(int(round((b - a) / .125))):
        at, k = a + s * .125, int(round((a + s * .125) / .125)) % 16
        if k % 4 == 0: boom(at)
        if slaps and k in (4, 12): lay(SLAP, at, -9, .1, "drum", -10)
        if hats and k % 4 == 2: lay(dust(.13, s), at, -17, .25, "drum")
        if hats and k % 2 == 1: lay(dust(.035, s), at, -23 + 3 * (k % 4 == 3), -.3, "drum")
        if low and line[k] is not None: lay(bass(note(E1 + line[k]), .118, open_), at, -8.5, 0, "low")
        if riff and bones[riff - 1][k] is not None: bone(E3 + bones[riff - 1][k] , at, -15.5, .35 * (-1) ** s)

def hit(at, notes=(E2, E2 + 7, E3 + 3), vol=-7, d=1.1, shut=2600):
    """A chord on a cut."""
    t = secs(d); lay(chord(notes, d, shut) * (np.exp(-t / (d * .3)))[:, None] * 3, at, vol, 0, "band", -8)
    lay(sweep(70 * np.exp(-t / .09) + 41.2) * np.exp(-t / (d * .38)), at, vol + 2, 0, "low"); kicks.append(at)

def suck(at, d, vol=-11, seed=1):
    """Paper tears, faster, and stops dead on the cut."""
    lay(tear(d, seed=seed), at - d, vol, 0, "fx", -16)

def press(at, vol=-1.5): lay(STAMP, at, vol, 0, "fx", -13); kicks.append(at)

def drone(a, b, vol=-22, shut=420, notes=(E2, E2 + 7, E3 + 1)):
    lay(fade(chord(notes, b - a, shut, .004) * 3, .35, .06), a, vol, 0, "band", -6)

# ---- the film

C = CUES
# 0 to 2. A bone in the dark, one heartbeat, a drop on its way down. It breaks.
drone(0, 2.0, -17); lay(HEART, 0.0, -4.5, 0, "fx", -16); lay(HEART * .8, 0.5, -7, 0, "fx", -16)
t = secs(.42); lay(sweep(1900 - 2600 * t) * (t / .42) ** 2 * .5, .58, -21, 0, "fx", -8)
lay(drip(520, .3), C["crack"], -9, 0, "fx", -6); lay(crack(), C["crack"], -3.5, 0, "fx", -9)
suck(2.0, .82, -8, 2); lay(flow(1.0, .25), 1.0, -14)

# 2 to 4. Old notes, wrong answers. Cut.
hit(C["old"]); groove(2.0, 3.5, riff=1, open_=.7); hit(C["wrong_answers"], (E2 + 1, E2 + 8, E3 + 5), -9)
lay(tear(.3, False, 4), C["slice"], -5, 0, "fx", -8); lay(crack(.2, 8), C["slice"], -10, .2, "fx", -10)

# 4 to 10. The note, the question, the wrong answer. Bones tick, blood drips, the stamp ends it, and a heart gets faster.
drone(4.0, 8.0, -15.5, 520, (E2, E3 + 1, E3 + 7)); lay(flow(4.0, 1.0, rise=False), 4.0, -21)
for k in range(16):
    at = 4 + k * .25; bone([E4, E4 + 7, E4 + 1, E4 + 7][k % 4], at, -21 + 3 * (k % 4 == 0), -.4 + .2 * (k % 5))
for at in (4.0, 5.0, 6.0, 7.0): lay(HEART, at, -7, 0, "fx", -18)
for at, n in ((4.0, E5), (4.75, E5 + 7), (5.75, E5 + 3), (6.5, E5 + 8), (7.25, E5 + 1)): lay(drip(note(n), .34), at, -17, .5, "fx", -4)
for k, at in enumerate(C["question_keys"]): lay(key(k), at, -20, -.25 + .5 * rng.random())
suck(C["wrong"], .45, -13, 6); press(C["wrong"])
drone(8.25, 9.95, -21, 380, (E2, E2 + 1)); suck(C["fixes"], .75, -11, 7)
for k, at in enumerate((8.5, 9.0, 9.375, 9.625, 9.8125)): lay(HEART, at, -10 + k * .8, 0, "fx", -14)

# 10 to 12. Claude fixes its own memory.
hit(C["fixes"], vol=-5); groove(10.0, 12.0, riff=1, open_=.9); hit(C["memory"], (E2 + 3, E2 + 10, E3 + 7), -8)
lay(splat(.7), C["fixes"], -10, 0, "fx", -10)

# 12 to 16. Say it, and the page moves.
groove(12.0, 13.5, riff=0, open_=.3, slaps=False); groove(13.5, 16.0, riff=2, open_=.55)
for k, at in enumerate(C["ask_keys"]): lay(key(40 + k), at, -13.5, -.3 + .6 * rng.random(), "fx", -22)
lay(drip(note(E5), .3), C["send"], -9, 0, "fx", -6); lay(tear(.22, False, 9), C["moves"], -12, .3); hit(C["moves"], (E2 + 5, E3, E3 + 8), -10)
press(C["moves_line"], -7)

# 16 to 18. Claude asks back, and you click.
groove(16.0, 17.5, hats=True, slaps=False, riff=0, open_=.25)
for k, at in enumerate(C["choices"]): lay(drip(note([E4 + 12, E4 + 15, E4 + 19][k]), .3), at, -10, -.4 + .4 * k, "fx", -6); bone(E4 + [0, 3, 7][k], at, -13)
lay(key(90), C["click"], -5, 0, "fx", -12); lay(STAMP, C["click"], -15); suck(18.0, .45, -11, 12)

# 18 to 22. You keep working: your keys are the hats now. Beside you, the vein fills.
hit(C["split"], vol=-8); groove(18.0, 21.0, hats=False, riff=2, open_=.45)
lay(flow(3.0, .5), 18.0, -9, .55, "fx", -14)
for k, at in enumerate(C["code_keys"]): lay(key(120 + k), at, -11.5, -.75 + .3 * rng.random(), "fx", -24)
for k in range(12): lay(drip(note([E4, E4 + 3, E4 + 7, E4 + 12][k % 4] + 12 * (k // 8)), .2), 18 + k * .25, -22 + k * .6, .6, "fx", -8)
press(C["keep_working"]); lay(HEART, 21.5, -9, 0, "fx", -12)

# 22 to 30. The test. Three questions, first the old note, then the new, each a step up. Then all three right.
hit(C["tested"], (E2, E2 + 7, E3 + 1), -7); groove(22.0, 24.0, riff=0, open_=.4); groove(24.0, 26.0, riff=2, open_=.5, slaps=False)
for k, at in enumerate(C["marks_old"]): (lay(crack(.08, 20 + k), at, -9, -.5, "fx", -12) if k < 2 else lay(drip(note(E4 + 12), .3), at, -10, -.5, "fx", -6))
for k, at in enumerate(C["marks_new"]): lay(drip(note([E4 + 12, E4 + 15, E4 + 19][k]), .34), at, -7, .5, "fx", -5); bone(E4 + [12, 15, 19][k], at, -10, .4); boom(at, -4)
drone(26.0, 27.75, -11, 1500, (E2 + 1, E2 + 8, E3 + 5)); lay(flow(1.75, .25), 26.0, -9); suck(27.75, 1.4, -7, 14)
for k in range(12): lay(SLAP, 26.25 + k * .125, -21 + k, 0, "drum")
lay(HEART, 27.75, -30)
hit(C["three"], (E2, E2 + 7, E3, E3 + 7), -2.5, 1.9, 4200); lay(splat(), C["three"], -6, 0, "fx", -8); groove(28.0, 30.0, riff=1, open_=1.0)

# 30 to 36. A fix that makes it worse. Half the beat, a stamp, a held breath, then time runs back.
hit(C["worse"], (E2 + 1, E2 + 8, E3 + 1), -7); drone(30.0, 32.0, -15, 600, (E2, E2 + 1, E3 + 7))
for at in (30.0, 31.0): boom(at); lay(SLAP, at + .5, -10, 0, "drum", -6)
for k in range(8): bone([E4 + 1, E4, E4 + 8, E4][k % 4], 30 + k * .25, -18, (-1) ** k * .4)
lay(crack(.1, 31), C["lost"], -7, .3, "fx", -8); suck(C["held"], .4, -12, 17); press(C["held"])
drone(32.3, 33.95, -20, 420, (E2, E2 + 7)); lay(HEART, 33.0, -8, 0, "fx", -12)
for at, n in ((32.75, E5 + 1), (33.5, E5)): lay(drip(note(n), .34), at, -17, .5, "fx", -4)
back = np.concatenate([BONE[E4 + n - 52][:int(.125 * R)] for n in (0, 3, 7, 12, 15, 19, 24, 19, 24, 24)])[::-1]
lay(unit(filt(back, "lowpass", 5200)), C["undo"], -8, 0, "fx", -8); lay(tear(1.25, seed=21), C["undo"], -11); lay(flow(1.9, .125), 34.0, -13)
hit(C["undo"], (E2, E2 + 7, E3 + 3), -9); boom(35.25); bone(E4, 35.25, -9); boom(35.5, -4); boom(35.75, -4); lay(HEART, 35.0, -12)

# 36 to 38. Six words, then nothing.
for k, at in enumerate(C["words"]):
    hit(at, [(E2, E2 + 7), (E2 + 1, E2 + 8), (E2 + 3, E2 + 10), (E2, E2 + 7), (E2 + 5, E3), (E2 + 7, E3 + 2)][k], -7, .4); boom(at); bone(E4 + [0, 1, 3, 7, 8, 12][k], at, -9, 0); lay(SLAP, at + .125, -13, 0, "drum")
press(C["one_box"], -2)

# 38 to 44. One drop falls into the name.
t = secs(.46); lay(sweep(2100 - 2900 * t) * (t / .46) ** 2 * .5, C["land"] - .47, -17, 0, "fx", -6); lay(HEART, 38.0, -12, 0, "fx", -12)
lay(splat(1.1), C["land"], -2.5, 0, "fx", -7); hit(C["land"], (E2, E2 + 7, E3 + 3, E3 + 7), -4.5, 3.4, 2300); lay(crack(.15, 40), C["land"], -13)
drone(39.0, 43.2, -15.5, 700, (E2, E2 + 7, E3 + 3))
for k, n in enumerate([12, 19, 15, 24, 19, 27, 24, 31]): bone(E3 + n, 39.5 + k * .25, -13 - k * .3, (-1) ** k * .45, -3)
for at in (40.0, 41.0, 42.0): lay(HEART, at, -7 - (at - 40) * 2.5, 0, "fx", -12)
press(C["url"], -9); lay(drip(note(E5), .4), 42.5, -13, 0, "fx", 0)
press(C["blood"], -2.5); lay(splat(.7), C["blood"], -8, .3, "fx", -8); hit(C["blood"], (E2, E2 + 7, E3 + 3), -9, 1.8, 1800)

# ---- the mix

def hall(x, d=1.5):
    """A small stone room, made of noise that fades."""
    t = secs(d); ir = np.stack([noise(d), noise(d)], 1); ir = filt(filt(ir, "highpass", 220), "lowpass", 5200) * np.exp(-t * 6.9 / d)[:, None]
    ir[:int(.012 * R)] = 0; ir /= np.sqrt((ir ** 2).sum(axis=0)); n = len(x) + len(ir)
    return np.fft.irfft(np.fft.rfft(x, n, axis=0) * np.fft.rfft(ir, n, axis=0), n, axis=0)[:len(x)]

duck = np.ones(len(buses["low"]))                        # everything steps back when the kick lands
env = 1 - .72 * np.exp(-secs(.3) / .075)
for at in kicks: i = int(at * R); duck[i:i + len(env)] = np.minimum(duck[i:i + len(env)], env)
gate = np.ones(len(duck))                                # the silences: nothing is left hanging in them
for a, b, floor in C["silence"]:
    i, j, k = int(a * R), int(b * R), int(.03 * R); gate[i:i + k] = np.linspace(1, floor, k); gate[i + k:j] = floor
wet = hall(buses["send"]) * .9
mix = buses["drum"] + (buses["low"] + buses["band"] * .9) * duck[:, None] + buses["fx"] + wet * (.5 + .5 * duck)[:, None] * gate[:, None]
mix = mix[:int(TOTAL * R)]; mix = sosfiltfilt(butter(2, 24, "highpass", fs=R, output="sos"), mix, axis=0)
low = filt(mix.mean(axis=1), "lowpass", 120)[:, None]; side = mix - mix.mean(axis=1, keepdims=True)
mix = mix.mean(axis=1, keepdims=True) + filt(side, "highpass", 140)  # one low end, in the middle

def limit(x, top):
    """Never over `top`, looking 2 ms ahead."""
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    peak = maximum_filter1d(np.abs(x).max(axis=1), int(.004 * R)); g = np.minimum(1, top / np.maximum(peak, 1e-9))
    from scipy.ndimage import minimum_filter1d
    g = uniform_filter1d(minimum_filter1d(g, int(.006 * R)), int(.006 * R)); return x * g[:, None]
def loud(path):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr.split("Summary")[-1]
    get = lambda k: float(out.split(k)[1].split()[0]); return get("I:"), get("Peak:")
gain = .5
for _ in range(5):
    x = limit(np.tanh(mix * gain * .9) / .9, db(-2.0)); x[-int(.5 * R):] *= np.linspace(1, 0, int(.5 * R))[:, None] ** 1.5
    wavfile.write("assets/sound/score.wav", R, (x * 32767).astype("i2")); lufs, peak = loud("assets/sound/score.wav")
    if abs(lufs + 14) < .15: break
    gain *= db((-14 - lufs) * .9)
print(f"{TOTAL:.1f} s, {lufs:.1f} LUFS, true peak {peak:.1f} dBFS")
