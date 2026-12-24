# Review

**Calls made.** The first cut had a voice; this one has none, by request. Same story, fewer words. The scene that said "it can't tell you a note changed the answer" went with the voice; the README still says it.

**Measured, in the finished MP4.** Every cut is within 18 ms of its hit, about half a frame. -14.6 LUFS, true peak -1.8 dBFS. `hyperframes check` passes with no error and six known warnings.

**Looked at.** Every scene and every cut, as stills. Flow was filmed again at a pace where its heart beats twice a bar.

**Nobody checked.** The sound was measured, not heard, and the film was not watched at full speed.

**Weakest shot.** Flow, 14.8 to 19.9 s: its labels are small on a phone.

**Kept on purpose.** Two or three frames of an empty list while `dshbrd` is typed: the app needs four letters before it guesses, and loses the match for one letter at `dshbr`. The film shows what the app does.

**To rebuild.** From this folder: `uv run --with numpy --with scipy python score.py`, then `node record.mjs <preview> <chrome> flow|panel|find` if the app changed, then `npm run render`. `score.wav` is not in the repo, so run `score.py` first. `assets/app/row.png` is a still from an earlier take.
