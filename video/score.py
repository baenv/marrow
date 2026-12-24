"""Cuts the score out of "Five Armies" (Kevin MacLeod, CC BY 4.0), adds the heart and the low hits, and prints
where each hit landed. A bar of the track is ten beats, 3.17 s. Run from this folder.
Needs numpy, scipy and ffmpeg: uv run --with numpy --with scipy python score.py"""
import json, subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, stft
RATE = 48000

def load(name, *filters):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f"assets/sound/raw/{name}.mp3", "-af", ",".join(filters) or "anull", "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, "f4").reshape(-1, 2).astype("f8")

def rise(a):
    """How much new sound there is every 5 ms."""
    f, t, z = stft(a.mean(axis=1), RATE, nperseg=1920, noverlap=1680)
    m = np.log1p(60 * np.abs(z))[f < 9000]
    return np.concatenate([[0, 0], np.maximum(m[:, 2:] - m[:, :-2], 0).mean(axis=0)])

def near(env, at, room=.12):
    """The strongest hit within `room` seconds of `at`."""
    a = int((at - room) * 200); return (a + int(np.argmax(env[a:int((at + room) * 200)]))) / 200

track = load("five-armies"); env = rise(track)
HITS = [near(env, 2.11 + 3.172 * n, .16) for n in range(13)]
print("hits in the track", [round(h, 2) for h in HITS])

# Three runs of the track, joined just before a pickup. The third starts after a choke.
LEAD = .62
def join(a, b):
    """The shift that lays bar `b` on bar `a` best."""
    x = env[int((HITS[a] - .7) * 200):int((HITS[a] + 1.2) * 200)]
    def fit(d): i = int((HITS[a] - .7 + d) * 200); return float(x @ env[i:i + len(x)])
    return max(np.arange(HITS[b] - HITS[a] - .1, HITS[b] - HITS[a] + .1, .005), key=fit)
s1 = join(3, 4)          # bar 3 is left out
s2 = join(6, 7)          # and bar 6
j1, j2 = HITS[3] - LEAD, HITS[6] - LEAD - s1
drop = HITS[7] - s1 - s2 + 3.172
s3 = HITS[8] - drop      # the drop is the track's eighth bar
end = HITS[12] - s3 + 3.172
CHOKE, FINAL = drop - 1.27, end
TOTAL = round((end + 4.05) * 30) / 30
out = np.zeros((int(TOTAL * RATE), 2))
def lay(sound, at, gain=1.0):
    i = int(at * RATE); n = min(len(sound), len(out) - i); out[i:i + n] += sound[:n] * gain
def run(a, b, shift, fade=.012, tail=.012):
    """Film time a..b, from the track `shift` seconds later."""
    i, n = int((a + shift) * RATE), int((b - a) * RATE)
    s = track[i:i + n].copy(); k, q = int(fade * RATE), int(tail * RATE)
    s[:k] *= np.linspace(0, 1, k)[:, None]; s[-q:] *= np.linspace(1, 0, q)[:, None]
    lay(s, a)
run(0, j1 + .012, 0); run(j1, j2 + .012, s1); run(j2, CHOKE, s1 + s2, tail=.09)
run(drop - .03, end - .33, s3, tail=.05)

rng = np.random.default_rng(7)
def room(sound, seconds, wet):
    """A hall made of fading noise, so that a cut chord rings on."""
    n = int(seconds * RATE); t = np.arange(n) / RATE
    ir = sosfilt(butter(2, [90, 3600], "band", fs=RATE, output="sos"), rng.standard_normal((n, 2)), axis=0) * np.exp(-t * 6.9 / seconds)[:, None]
    ir /= np.sqrt((ir ** 2).sum(axis=0)); m = len(sound) + n
    return np.fft.irfft(np.fft.rfft(sound, m, axis=0) * np.fft.rfft(ir, m, axis=0), m, axis=0) * wet
def boom(low=34, seconds=2.4):
    t = np.arange(int(seconds * RATE)) / RATE
    s = np.sin(2 * np.pi * (low * t + 60 * .06 * (1 - np.exp(-t / .06)))) * np.exp(-t / (seconds * .24)) * np.minimum(t / .003, 1)
    return np.stack([s, s], 1)
def bit(a, b): return track[int(a * RATE):int(b * RATE)].copy()

lay(room(bit(CHOKE + s1 + s2 - .5, CHOKE + s1 + s2), 1.1, .5), CHOKE - .5)   # the choke leaves a short tail
lay(room(bit(end - .33 + s3 - .3, end - .33 + s3), .7, .4), end - .63)
last = bit(HITS[0] - .01, HITS[0] + 2.55); k = int(.9 * RATE); last[-k:] *= np.linspace(1, 0, k)[:, None] ** 2
slam = bit(HITS[8] - .01, HITS[8] + .3); slam *= np.linspace(1, 0, len(slam))[:, None]
lay(last, FINAL - .01); lay(slam, FINAL - .01, .9)
lay(room(bit(HITS[8], HITS[8] + .45), 4.2, 1.1), FINAL)
bars = [HITS[0], HITS[1], HITS[2], HITS[4] - s1, HITS[5] - s1, HITS[7] - s1 - s2] + [HITS[n] - s3 for n in range(8, 13)] + [FINAL]
for n, gain in {0: .3, 3: .55, 6: .6, 8: .5, 11: .7}.items(): lay(boom(), bars[n], gain)
heart = load("heartbeat", "lowpass=f=900"); heart /= np.abs(heart).max(); peak = np.argmax(np.abs(heart).max(axis=1)) / RATE
lay(heart, CHOKE + .62 - peak, .55)                                            # one heartbeat in the silence

fade = int(1.2 * RATE); out[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
wavfile.write("/tmp/score-raw.wav", RATE, (out / np.abs(out).max() * .9).astype("f4"))
mixed = rise(out)
found = [near(mixed, b, .06) for b in bars]
print("choke", round(CHOKE, 3), "total", TOTAL, "frames", round(TOTAL * 30))
print("bars", [round(b, 2) for b in bars]); print("measured", [round(b, 2) for b in found])
i = [int(k) for k in range(12, len(mixed) - 12) if mixed[k] == mixed[k - 12:k + 13].max() and mixed[k] > np.percentile(mixed, 88)]
json.dump({"total": TOTAL, "choke": round(CHOKE, 3), "bars": [round(b, 3) for b in found], "onsets": [round(k / 200, 3) for k in i]}, open("beats.json", "w"))
print("onsets", ' '.join(f"{k / 200:.2f}" for k in i))
# Limited, then set to -14.5 LUFS.
chain = "acompressor=threshold=-14dB:ratio=2.2:attack=12:release=180,"
def loud(c):
    e = subprocess.run(["ffmpeg", "-i", "/tmp/score-raw.wav", "-af", c + "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(e.rsplit("I:", 1)[1].split()[0]), float(e.rsplit("Peak:", 1)[1].split()[0])
gain = 0
for _ in range(4): gain += -14.5 - loud(f"{chain}volume={gain}dB,alimiter=limit=.8:level=0:attack=4:release=90,")[0]
final = f"{chain}volume={gain}dB,alimiter=limit=.8:level=0:attack=4:release=90"
print("loudness, peak", loud(final + ","))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "/tmp/score-raw.wav", "-af", final, "-ar", "48000", "-map_metadata", "-1", "-c:a", "pcm_s16le", "assets/sound/score.wav"], check=True)
