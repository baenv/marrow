<div align="center">

<img src="docs/marrow.svg" alt="marrow" width="320">

**See what Claude Code remembers, and whether it uses it.**

[Install](#install) · [Use it](#use-it) · [What it reads and writes](#what-it-reads-and-writes) · [What it can't tell](#what-it-cant-tell)

</div>

![The Flow page with made-up notes: each note runs through MEMORY.md to what became of it](docs/flow.png)

> [!WARNING]
> **marrow is early.** It is written in [Blood](https://blood-lang.org) 0.0.21, which is pre-alpha. It has been run on one Mac.

Claude Code saves notes about you and your projects, and loads them in later sessions. marrow is a Mac app that reads those notes and Claude Code's logs, and shows which notes get used.

- **Advice for each note.** Keep it, check it or fix it, with the reason. It finds an index that is too long, notes the index doesn't list, notes that nearly repeat each other, and notes nobody has read.
- **Live.** When Claude opens a note, the note lights up, usually within a second.
- **Search.** `dshbrd` finds "dashboards". Notes named like your search come first.
- **Read-only.** It never changes a note, and it never uses the network.

## Install

You need a Mac with Apple Silicon, macOS 15 or newer, and Xcode Command Line Tools 16.3 or newer (`xcode-select --install`). In this folder, run:

```sh
sh install.sh
open ~/Applications/Marrow.app
```

The script installs the Blood compiler in `~/.blood` if you don't have it, builds marrow and puts `Marrow.app` in `~/Applications`.

To look around with made-up notes, run `out/marrow --sample`. To print your notes in the terminal, run `out/marrow --text`.

## Use it

![The Notes page with made-up notes, and one note open](docs/notes.png)

**Notes** has a row for each note and a step for every four days. A red shape means Claude used the note then, a grey one means it didn't, and a pink line marks when the note was saved. Start with the "needs care" tab, and click a row to see why.

**Flow** draws each note as a blood vessel, from the note, through `MEMORY.md`, to what became of it. The busier the note, the faster it beats. A red × is a note that `MEMORY.md` doesn't list. With more than 24 notes, each vessel is a project. "replay" plays the last 32 days.

| Key | Does |
|---|---|
| Cmd+F | Search titles, descriptions, text, file names and projects |
| Esc | Close the note, then stop the replay, then clear the search |

## What it reads and writes

| | |
|---|---|
| Reads | `~/.claude/projects`, or `projects` in `CLAUDE_CONFIG_DIR` |
| Writes | `~/.marrow/history.tsv`: times, session ids, and file and project names. Never your messages. |
| Network | None |

Claude Code deletes its logs after 30 days unless you change that. marrow keeps the dates, so open it at least once a month.

On one Mac with 17 GB of logs, the first start took about 10 seconds and 1.1 GB of memory, and then marrow settled at 200 MB. At rest it used 5% to 8% of a core on Notes and 20% to 30% on Flow, which never stops moving.

## What it can't tell

- The answers shown came after Claude used a note. That doesn't prove the note changed them.
- It finds notes that nearly repeat each other, not notes that contradict each other.
- It counts notes that Claude opened with its file tools or a shell command that names the full path, and notes that Claude Code added to a message. It misses a shell command that changes folder first.
- It counts one load of `MEMORY.md` for each session. That is wrong for sessions that ran with auto memory turned off.
- It doesn't follow the `autoMemoryDirectory` setting, or show CLAUDE.md files and subagent memory.
- A note shows its first 200 lines, and no pictures.
- The Mac app doesn't follow the system's Reduce Motion setting yet.

## Code

| Folder | Holds |
|---|---|
| [`core/`](core/) | Reads notes and logs, and gives the advice |
| [`view/`](view/) | Draws the window, with Blood's `ui`, `fuzzy` and `md` packages |
| [`app/`](app/) | The Mac app. It follows the logs on a second thread, with `watch` |
| [`web/`](web/), [`page/`](page/) | The same window for a browser. It has only made-up notes |

Run `blood test` for the tests. They use an in-memory file system and never touch your notes.

## License and credits

marrow is under the [MIT license](LICENSE).

The look follows [blood-lang.org](https://blood-lang.org). The halftone drops follow `site/Beat.blood`, and `page/ui` is a changed copy of the browser host, both from [Blood](https://github.com/anomalyco/blood) ([MIT](page/ui/LICENSE)). The type is [OpenMono](page/fonts/OpenMono-OFL.txt), and the wordmark is cut from [Anton](page/fonts/anton-OFL.txt), both under the SIL Open Font License.

marrow is not made by Anthropic.
