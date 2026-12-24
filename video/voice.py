"""Speaks the script with Kokoro on this machine. Run it in an environment with kokoro-onnx and soundfile."""
import os, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
home = os.path.expanduser("~/.cache/hyperframes/tts/")
k = Kokoro(home + "models/kokoro-v1.0.onnx", home + "voices/voices-v1.0.bin")
LINES = {
    "a": "You told Claude: no deploys on a Friday.",
    "b": "Claude wrote it down.",
    "c": "Did it ever read it again?",
    "d": "This is Marrow.",
    "e": "Every note Claude saved is a vessel.",
    "f": "If Claude opens it, blood moves.",
    "g": "If it doesn't, it runs dry.",
    "h": "Your Friday rule? Read twice. In a month.",
    "i": "And there's a second note that says the same thing.",
    "j": "So: fix it.",
    "k": "Can't spell a note's name? It finds it anyway.",
    "l": "It can't tell you a note changed the answer. Only that the answer came after.",
    "m": "It never changes a note. And nothing leaves your Mac.",
    "n": "That's Marrow. Written in Blood.",
}
voice, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
for key, text in LINES.items():
    a, rate = k.create(text, voice=voice, speed=1.0, lang="en-us")
    loud = np.flatnonzero(np.abs(a) > 0.01)
    a = a[max(0, loud[0] - 480): loud[-1] + 2400]
    sf.write(f"{out}/{key}.wav", a, rate)
    print(key, round(len(a) / rate, 2), text)
