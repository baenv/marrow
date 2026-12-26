<div align="center">

<img src="docs/logo.svg" width="112" alt="">

<img src="docs/marrow.gif" width="960" alt="marrow: what Claude Code remembers, and whether it uses it. Saved notes run like blood vessels through a beating heart, MEMORY.md, to what became of them.">

[try it in your browser](https://marrow.nineheavens.online) · [the film](docs/intro.mp4) · [install](#install) · [use it](#use-it) · [ask Claude](#ask-claude) · [what it can't tell](#what-it-cant-tell)

</div>

Claude Code saves notes about you and your projects. **marrow shows which ones it uses.**

**a verdict for each note.** keep it, check it or fix it, and why.<br>
**ask Claude.** say what you want. it finds the notes, checks them against your project and fixes them in the background.<br>
**tested.** each fix is tried on a few questions before it's written. you see the score, and you can undo it.<br>
**live.** a note lights up when Claude opens it.

**early.** a Mac app in [Blood](https://blood-lang.org) 0.0.21, which is pre-alpha. tried on one Mac.

## install

```sh
git clone https://github.com/baenv/marrow && cd marrow
sh install.sh && open ~/Applications/Marrow.app
```

needs Apple Silicon, macOS 15 and Xcode Command Line Tools 16.3. it installs Blood in `~/.blood` if you don't have it.

no notes yet? `out/marrow --sample` opens made-up ones.

## use it

<img src="docs/notes.png" width="960" alt="The Notes page with made-up notes. One note is open, with its verdict and the buttons to settle it. The ask box is at the bottom.">

**notes.** each step is four days. red: Claude used it. grey: it didn't. start with "needs care".<br>
**flow.** `MEMORY.md` is the heart. notes run into it, and out to what became of them. the busier the note, the faster it beats. an amber × is missing from `MEMORY.md`.<br>
**search.** Cmd+F. `dshbrd` finds "dashboards".

## ask Claude

<img src="docs/test.png" width="960" alt="A request in the ask box, with made-up notes: check the checkout note and fix it. Done and tested. It works: 1 of 3 right before, 3 of 3 after. Below it, two questions, each with the old answer and the new one.">

Cmd+K, then say it your way:

- "show corrections to fix in shop" moves the page. "list fix" shows only the notes to fix.
- "is the checkout note still right?" compares it with the project.
- "check the npm notes and fix them" does the work. a blood vessel fills as Claude goes, and each step is named.
- "ask me what to fix" gives you choices to click.

**let Claude check, or fix it.** on a note marked check or fix. one click, and Claude settles it while you do something else. when it can't tell, it changes nothing and leaves the choice to you.<br>
**add to MEMORY.md.** on a note the index doesn't list. it gets its line at once, and Claude isn't asked.<br>
**keep.** on a note marked check, or one that says the same as another. you say it's still right, and marrow leaves it alone for 90 days.<br>
**delete.** on any note but the index. it goes at once, with its line in MEMORY.md, and Claude isn't asked.<br>
**the test.** before a fix is written, Claude answers the same few questions twice: once with the old notes, once with the new. you see both answers and the score.<br>
**held back.** if the new notes lose a right answer, the fix waits. you can still **write it anyway**.<br>
**undo.** puts the old notes back.

## what it keeps

`~/.marrow/history.tsv`: times, session ids, file and project names. never your messages.

Claude Code deletes its logs after 30 days. open marrow once a month to keep the dates.

## what happens when you ask

it runs the Claude Code on your Mac, with your account, so it counts toward your usage. your question, the list of notes and what Claude reads in your projects go to Anthropic, as in any session. the test of a fix also sends the notes and up to 20 of your earlier messages in that project, and runs Claude 4 to 7 more times for each project. if the test itself fails, the fix is written and marked "not tested". until you ask, marrow uses no network.

Claude can read the projects and change copies of the notes. it can't run commands or change your code. marrow then writes a project's changes to the real notes, all of them or none: if one of those notes changed meanwhile, it writes nothing there and tells you. both versions are in `~/.marrow/undo`. a fix that waits is in `~/.marrow/held`.

what you ask about one project, or with a note open, can change the notes of that project only.

## what it can't tell

- whether a note changed an answer in your past sessions. only that the answer came after it.
- whether a fix helps with everything. the test asks 1 to 4 questions, and Claude writes and marks them.
- whether two notes contradict each other. it finds notes that repeat.
- reads by a shell command that changes folder first.
- whether auto memory was off. it counts one load of `MEMORY.md` for each session.
- notes of a project whose folder moved or went: they're hidden, because Claude can't load them there.
- anything about CLAUDE.md, subagent memory or `autoMemoryDirectory`.

## the numbers

18 GB of logs, one Mac.

**10 s** to start the first time. Up to 180 MB of memory meanwhile, then **110 MB**.<br>
**20% to 24%** of a core while you work in it, as both pages move all the time. **11%** while you work in another app beside it, **3%** when other windows cover it.

## code

[`core/`](core/) reads and judges. [`view/`](view/) draws. [`app/`](app/) is the Mac app. [`web/`](web/) and [`page/`](page/) are the intro page, with made-up notes: `sh page/build.sh`. `blood test` runs the tests.

**to change the code.** `brew install gitleaks`, then `git config core.hooksPath .githooks`. a commit is checked for secrets, real home folders and files over 5 MB, and has to compile. the tests run before the code leaves your Mac. CI looks for secrets once more.

**hemoji.** the look, as a set of its own: [197 icons in blood](https://hemoji.nineheavens.online), as svg, png and gif. `page/hemoji/` draws them.

[MIT](LICENSE). look and halftone after [Blood](https://github.com/anomalyco/blood) ([MIT](page/ui/LICENSE)). type: [OpenMono](page/fonts/OpenMono-OFL.txt) and [Anton](page/fonts/anton-OFL.txt) (OFL). the film's music and sounds are [made by a script](video/score.py). not made by Anthropic.
