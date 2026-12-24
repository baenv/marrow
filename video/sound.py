"""Mixes the three tracks under the voice: the heart, the effects and the air. Needs numpy, soundfile and ffmpeg."""
import subprocess, numpy as np, soundfile as sf
RATE, BEAT = 48000, 32 / 30
TOTAL = 44 * BEAT
def load(name, *filters):
    chain = ",".join(filters) or "anull"
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"assets/sound/raw/{name}.mp3", "-af", chain, "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, "f4").reshape(-1, 2).copy()
    return a / np.abs(a).max()
def hit(track, sound, at, gain):
    """Lays a sound so that its loudest moment is one frame after `at`."""
    first = int((at + 1 / 30) * RATE) - int(np.argmax(np.abs(sound).max(axis=1)))
    if first < 0: sound, first = sound[-first:], 0
    end = min(len(track), first + len(sound)); track[first:end] += sound[: end - first] * gain
def empty(): return np.zeros((int(TOTAL * RATE), 2), "f4")

# The heart stops when the note is forgotten, and again when a vessel runs dry or a claim does.
heart, beat = empty(), load("heartbeat", "lowpass=f=900")
steady = {0: .5, 1: .42, 2: .42, 3: .42, 4: .6, 8: .7, 9: .5, 10: .42, 11: .42, 12: .42, 13: .42, 14: .42, 15: .36, 18: .6, 18.5: .75, 19.5: .4, 20.5: .4,
          21: .4, 22: .4, 23: .6, 24: .7, 25: .42, 26: .4, 27: .36, 28: .4, 29: .4, 30: .4, 31: .36, 32: .4, 33: .4, 34: .3, 36: .7, 37: .42, 38: .42, 39: .42, 40: .42, 41: .75, 42: .5, 43: .36}
for k, gain in steady.items(): hit(heart, beat, k * BEAT, gain * .7)

effects = empty()
press, slam = load("impact-bass-2", "lowpass=f=2800"), load("impact-bass-1", "lowpass=f=2800")
sweep, short, key = load("whoosh-cinematic", "highpass=f=90", "lowpass=f=2800"), load("whoosh-short", "highpass=f=90", "lowpass=f=2800"), load("key-press", "lowpass=f=5000")
hit(effects, press, 4 * BEAT, .34)                    # the sentence becomes a line
hit(effects, sweep, 8.1 * BEAT, .16)                  # red floods in
hit(effects, slam, 8 * BEAT, .45)                     # the mark
hit(effects, short, 10 * BEAT - .06, .2)              # the drop swallows the frame
for k, at in enumerate((20, 24, 28, 30, 35, 37)): hit(effects, key[:, ::(1, -1)[k % 2]], 28 * BEAT + at / 30, (.17, .13, .15)[k % 3])
hit(effects, slam, 24 * BEAT, .45)                    # FIX IT
hit(effects, short, 25 * BEAT + .1, .16)              # the stamp finds its place
hit(effects, press, 41 * BEAT, .4)                    # the last drop

air = load("drone")[: int(TOTAL * RATE)]
air /= np.sqrt(np.mean(air ** 2))
t = np.arange(len(air)) / RATE
level = np.interp(t, [0, .4, 5.3, 5.6, 8.2, 8.6, 16.4, 17.2, 18.1, 36.9, 37.6, 38.4, 45.2, TOTAL], [0, 1, 1, .25, .25, 1, 1, .4, 1, 1, .3, 1, 1, 0])
air *= (.016 * level)[:, None]  # 14 dB under the voice
for name, track in {"heart": heart, "effects": effects, "air": air}.items():
    print(name, "peak", round(float(np.abs(track).max()), 2)); sf.write(f"assets/sound/{name}.wav", track, RATE, subtype="PCM_16")
