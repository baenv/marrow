<div align="center">

<img src="docs/marrow.gif" width="960" alt="marrow: what Claude Code remembers, and whether it uses it. Saved notes run like blood vessels through MEMORY.md to what became of them.">

[try it in your browser](https://marrow.nineheavens.online) · [install](#install) · [use it](#use-it) · [what it can't tell](#what-it-cant-tell)

</div>

Claude Code saves notes about you and your projects. **marrow shows which ones it uses.**

**a verdict for each note.** keep it, check it or fix it, and why.<br>
**live.** a note lights up when Claude opens it.<br>
**ask Claude.** it shows, checks and fixes notes for you. nothing changes until you ask, each fix is tested first, and you can undo it.

**early.** a Mac app in [Blood](https://blood-lang.org) 0.0.21, which is pre-alpha. tried on one Mac.

## install

```sh
git clone https://github.com/baenv/marrow && cd marrow
sh install.sh && open ~/Applications/Marrow.app
```

needs Apple Silicon, macOS 15 and Xcode Command Line Tools 16.3. it installs Blood in `~/.blood` if you don't have it.

no notes yet? `out/marrow --sample` opens made-up ones.

## use it

<img src="docs/notes.png" width="960" alt="The Notes page with made-up notes, and one note open with its verdict">

**notes.** each step is four days. red: Claude used it. grey: it didn't. start with "needs care".<br>
**flow.** the busier the note, the faster it beats. a red × is missing from `MEMORY.md`.<br>
**search.** Cmd+F. `dshbrd` finds "dashboards".<br>
**ask.** Cmd+K. "show corrections to fix in shop" moves the page. "check the npm notes and fix them" does the work, and shows each step. "list fix" shows only the notes to fix. "ask me what to fix" gives you choices to click.<br>
**resolve.** on a note marked check or fix. Claude compares it with the project and settles it in the background. then **undo**, if you don't like it.<br>
**the test.** before a fix is written, Claude answers the same few questions twice: once with the old notes, once with the new. you see both answers and the score. if the new notes lose a right answer, the fix waits, and you can still **write it anyway**.

## what it keeps

`~/.marrow/history.tsv`: times, session ids, file and project names. never your messages.

Claude Code deletes its logs after 30 days. open marrow once a month to keep the dates.

## when you ask Claude

it runs the Claude Code on your Mac, with your account, so it counts toward your usage. your question, the list of notes and what Claude reads in your projects go to Anthropic, as in any session. the test of a fix also sends the notes and up to 20 of your earlier messages in that project, and runs Claude 4 to 7 more times for each project. if the test itself fails, the fix is written and marked "not tested". until you ask, marrow uses no network.

Claude can read the projects and change copies of the notes. it can't run commands or change your code. marrow puts the changes in the real notes, skips one that changed meanwhile, and keeps both versions in `~/.marrow/undo`. a fix that waits is in `~/.marrow/held`.

## what it can't tell

- whether a note changed an answer in your past sessions. only that the answer came after it.
- whether a fix helps with everything. the test asks 1 to 4 questions, and Claude writes and marks them.
- whether two notes contradict each other. it finds notes that repeat.
- reads by a shell command that changes folder first.
- whether auto memory was off. it counts one load of `MEMORY.md` for each session.
- notes of a project whose folder moved or went: they're hidden, because Claude can't load them there.
- anything about CLAUDE.md, subagent memory or `autoMemoryDirectory`.

## the numbers

17 GB of logs, one Mac.

**10 s** to start the first time, with 1.1 GB of memory. then **200 MB**.<br>
**5% to 8%** of a core at rest. **20% to 30%** on flow, which never stops moving.

## code

[`core/`](core/) reads and judges. [`view/`](view/) draws. [`app/`](app/) is the Mac app. [`web/`](web/) and [`page/`](page/) are the intro page, with made-up notes: `sh page/build.sh`. `blood test` runs the tests.

[MIT](LICENSE). look and halftone after [Blood](https://github.com/anomalyco/blood) ([MIT](page/ui/LICENSE)). type: [OpenMono](page/fonts/OpenMono-OFL.txt) and [Anton](page/fonts/anton-OFL.txt) (OFL). [the film](docs/intro.mp4)'s music: ["Five Armies"](https://incompetech.com) by Kevin MacLeod, cut and mixed ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). not made by Anthropic.
