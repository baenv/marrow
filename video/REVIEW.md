# Review

**Measured, in the finished MP4.** 44.0 s, 2640 frames. The picture changes on the frame of its cue at every cut, and the sound rises within 2 ms of it (12 ms at two of the six words). -14.1 LUFS, true peak -1.6 dBFS. `hyperframes check` passes with no error; its warnings are about lines that stay up for less time than it takes to read them slowly.

**Looked at.** Two stills of every second, five frames around the cuts, and every scene large. The first cut was 38 s; three bars went in where there was too little time to read: the wrong answer, the table of answers, and the fix that is held back.

**Nobody checked.** The sound was measured, not heard, and the film was not watched at full speed.

**Weakest shot.** The app at 14 to 16 s: its labels are small on a phone, so a red line says what happens.

**Known.** The six words at 36 s each stay up for a quarter of a second. They repeat what the film has already shown.

**To rebuild.** From this folder: `sh cues.sh` after a change to `cues.json`, `uv run --with numpy --with scipy python score.py`, `uv run --with numpy --with numba python bone.py`, `sh ../page/build.sh` and `node record.mjs ../out/site <chrome> ask work held`, then `npm run render`. The sound and the four clips are not in the repo, because these scripts make them.
