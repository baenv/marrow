# Spec

GOAL: a Claude Code user wonders which of their own saved notes Claude ever opened, and knows marrow answers it.
OUTPUT: HyperFrames, 1920 x 1080, 30 fps, 1230 frames = 41.0 s. No voice. The music tells it, with a few words on screen.
TIME: the score sets every cut. A bar is ten beats, 3.17 s. `score.py` measures the hits in the finished score and writes them to `beats.json`; every cut sits on the frame nearest its hit.
LOOK: ground `#0a0a0a` with stain dots `#3a0b13`; ink white; accent `#dc1f3a`, stamps `#e8324c`. OpenMono Cond in capitals for lines. OpenMono Kinky for file names and note text. OpenMono Bold for the figure and the stamp. Every tone is square dots on staggered rows, 16 px apart. No glow, no gradients, no blur.
MOTION: a word that lands on a hit is there on that frame, large, and settles in a few frames. Squeezes speed up into the next hit. Landed words hold still.

| Frame | Cut, s | Hit, s | Scene | On screen |
|------:|-------:|-------:|-------|-----------|
| 0 | 0.000 | | said | YOU TOLD CLAUDE |
| 64 | 2.133 | 2.115 | said | NO DEPLOYS ON A FRIDAY |
| 159 | 5.300 | 5.290 | said | pressed into a vessel; CLAUDE WROTE IT DOWN |
| 254 | 8.467 | 8.480 | said | DID IT EVER READ IT AGAIN? The vessel dries, red floods in |
| 348 | 11.600 | 11.590 | mark | MARROW. WHICH NOTES DOES CLAUDE USE? |
| 444 | 14.800 | 14.785 | flow | the real Flow page; CLAUDE OPENS A NOTE, BLOOD MOVES. |
| 539 | 17.967 | 17.965 | flow | NO READS, IT RUNS DRY. |
| 596 | 19.867 | 19.867 | hush | the music stops. AND FRIDAY? One heartbeat |
| 634 | 21.133 | 21.140 | twice | the drop: 2x, then READS IN A MONTH over the note's real row |
| 730 | 24.333 | 24.335 | same | two notes slide together and match |
| 824 | 27.467 | 27.465 | same | the FIX IT stamp, then the app's real panel |
| 918 | 30.600 | 30.595 | find | real search, `dshbrd`; SPELL IT BADLY. STILL FOUND. |
| 1013 | 33.767 | 33.785 | safe | READ-ONLY. NO NETWORK |
| 1109 | 36.967 | 36.955 | end | the drop lands in the mark; install lines; written in Blood |

SOUND: the score below, one heartbeat in the silence, low booms and a ring-out made by `score.py`. -14.6 LUFS, peak -1.8 dBFS.
BANNED: a voice, glow, blur, particles, a title over a dimmed screenshot, three cards, a typed opener, any claim the README does not make.

## Music and sounds

- "Five Armies" Kevin MacLeod ([incompetech.com](https://incompetech.com)). Licensed under Creative Commons: By Attribution 4.0, http://creativecommons.org/licenses/by/4.0/. Changed: `score.py` leaves out two bars, cuts to silence before the drop and adds the booms, the heartbeat and the ending. `assets/sound/raw/five-armies.mp3` is the first 46 s of the track. **The license asks for this credit wherever the film is shown.**
- [Single Heartbeat Clean](https://freesound.org/s/22440/), Freesound, CC0.
