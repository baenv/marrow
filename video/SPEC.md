# Spec

GOAL: someone who uses Claude Code sees that an old note gives a wrong answer, and that marrow has Claude correct the note and prove it with a test.
OUTPUT: HyperFrames, 1920 x 1080, 60 fps, 2640 frames = 44.0 s. No voice. Made to be followed with the sound off.
TIME: 120 beats a minute, a bar is 2 s. Every hit has a name and a time in `cues.json`. The score, the picture and the filmed app all read that file, so they can't drift.
LOOK: ground `#0a0a0a`, white, one red `#dc1f3a`, paper `#f4f1ec`. Anton with torn edges for the big words, OpenMono for what is typed and for file names, the app's own mark. Stamps and labels are torn boxes. Greys are square dots.
MOTION: a word is there on the frame of its hit, large, and settles within 0.2 s. Stamps shake the frame. No fades between scenes.

| Second | Scene | On screen |
|-------:|-------|-----------|
| 0 | bone | a drop breaks the bone at 1.0 |
| 2 | old | OLD NOTES, WRONG ANSWERS, one cut through it |
| 4 | note | the note, the question, the answer; at 8.0 WRONG, it is on for every shop now |
| 10 | fixes | CLAUDE FIXES ITS OWN MEMORY |
| 12 | ask | the real app: "what is out of date?"; the page moves; Claude asks back; a click at 17.5 |
| 18 | work | your code and the app side by side; YOU KEEP WORKING |
| 22 | test | three questions, the old note and the new; at 28.0 3 OF 3 |
| 30 | held | the real app: a fix that loses a right answer; HELD BACK; UNDO PUTS IT BACK |
| 36 | words | ASK SHOW CHECK FIX TEST UNDO, all of it from ONE BOX |
| 38 | end | the drop lands in the mark; what it does, the address, what is made up; at 41 the stamp: written in Blood |

SOUND: all of it is made by `score.py`: no samples, no library, no sounds of Claude Code. Struck bone is the melody, drops and a heart keep time, a crack is the snare, torn paper leads into the cuts, a stamp lands the red labels, and in the split screen your keys are the hats. -14 LUFS, true peak under -1 dBFS.
BANNED: a voice, glow, blur, gradients, stock music, a title over a dimmed screenshot, real notes or real folder names, any claim the README does not make.

## Made up

The project `shop`, its notes, the questions and the answers are made up, and the waiting is sped up. The film says so at the end. The app screens are the real app, filmed through the web preview by `record.mjs`; the lines Claude says are written there.

## Type

- Anton, by the Anton Project Authors, SIL Open Font License 1.1 (`assets/fonts/Anton-OFL.txt`). `torn.py` cut it down to the letters used and tore the edges.
- OpenMono, SIL Open Font License 1.1 (`assets/fonts/OpenMono-OFL.txt`).
