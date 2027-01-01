---
name: record
description: Use when the session produced something a later session needs that the code cannot show (the owner corrected you, explained why something works the way it does, stated a fact about the app or its users, or chose between real options), when the owner starts, moves forward, finishes or drops work that spans several sessions, or when the owner types /record. Proposes recording it as a guide rule, a new guide, a decision record or a plan update in `docs/`, writes it only when the owner says yes, and when the owner says no writes their reason down so later proposals follow it.
---

# Record

The docs are an `AGENTS.md` table of what to read when, and a `docs/` folder with `guides/`, `active/`, `archive/` and `decisions/`.

## 1. Read what the owner already decided about recording

Read `docs/guides/docs.md` with the Read tool. Its rules say what gets recorded and what does not, including every earlier "no" from the owner. Follow them over anything below.

## 2. Pick what each item is

Go through the session and keep only what the code cannot show. For each item, pick exactly one:

| The item is | It goes to |
| --- | --- |
| A rule or fact for work an existing guide covers | That guide in `docs/guides/`: a fact into the section whose **Source:** names its files, a rule as the next `### N. Title` under `## Rules` |
| Knowledge for a kind of work no guide covers | A new guide `docs/guides/<name>.md`, plus its one pointer: a `.claude/rules/<name>.md` with `paths:` when the work touches a folder, else a row in `AGENTS.md` |
| A choice between real options whose reason the code cannot show and that outlives any plan (a service kept, a feature refused) | The next `docs/decisions/<NNNN>-<name>.md`; a choice a plan's task settles stays under that task's `Found:` |
| A guide rule or decision this session proved wrong | That rule rewritten, or a new decision superseding the old one |
| Work that spans several sessions (see step 3) | A plan in `docs/active/` |
| A fact about one machine or one person's setup (a missing tool, a local port, a local path) | Never `docs/`, which is public: this project's memory folder (`~/.claude/projects/<project>/memory/`, named in your system-reminder), personal and outside git, as a file named `machine-<topic>.md` with a line pointing to it in `MEMORY.md`; never the global `~/.claude/CLAUDE.md` (it loads in every project) nor `CLAUDE.local.md` (it stops `AGENTS.md` from loading) |
| Something the code shows, or a check enforces (`tests/plugins/conventions/`, ESLint) | Nothing |

## 3. Plans: only real multi-session work

A plan keeps work that spans sessions on track. `docs/active/` stays small only if plans are rare and closed on time:

- **Create a plan** only when the work will take several sessions and has a "done when" someone can check (a feature with many parts, a move of many files). Never for work one session finishes. Before proposing a new plan, read the plans in `docs/active/`: when one already has the same goal, add tasks there instead.
- **Update a plan** when this session finished tasks of it (tick them `- [x] ` and fill their `Found:` line) or found new ones (add them `- [ ] `). A task is finished when its change works and its checks pass where you can run them (tests, the running app); tick it in the same commit as that change. Checking a release belongs to the plan's `## Done when`, never to a task.
- **Close plans** whenever you propose anything about plans: list each plan of `docs/active/` with its last change (`git log -1 --format=%cs -- docs/active/<name>.md`), and propose moving each finished one to `docs/archive/` under `> DO NOT FOLLOW: finished YYYY-MM-DD.`, and each abandoned one under `> DO NOT FOLLOW: dropped YYYY-MM-DD, because <the owner's reason>.`

A plan must let a new session, or an agent without the conversation, do every task from the plan alone. A plan is written before the code was read, so it records what to learn and what to decide, never what to change: a task that says what to change is a session deciding without research, and later sessions follow it as if it had been proven. It holds, in this order:

- `# Title`, then `**Started:** YYYY-MM-DD`.
- `## Goal`: why and for whom, in two or three sentences.
- `## Sources`: one `- ` line per place the requirements came from, precise enough to find again (the owner's words and their date, the study, the file).
- `## Requirements`: what must be true when the work is done, numbered `- **R1.** ...`, `- **R2.** ...` in the order the sources give them (not the build order), each one testable sentence in the source's own terms, ending with its source in parentheses. Copy the exact rules here (numbers, names, wording the owner gave): the plan is the only place a later session can read them. A requirement comes only from the owner or from a source the owner gave; something you found yourself (a bug, a leak, a gap, a rule you inferred) is never a requirement on its own: propose it to the owner as its own line in step 4, and add it only on a yes, ending with `(approved by the owner, YYYY-MM-DD)`.
- `## Open questions`: one `- ` line per question still waiting on someone, naming who; `None.` when there is none. A task that depends on an open question waits.
- `## Tasks`: `- [ ] T1. <the outcome as a whole> (R1, R3)` lines, numbered in the order the owner gave or the order the work depends on, never by how hard or quick a task looks, each ending with the requirements it delivers and followed by four indented lines, in this order:
  - `  - Read:` everything that bears on the decision, in full: the whole area of our code and its tests, not the files the owner mentioned; the installed source of every library on the path; the vendor's docs for every external service involved; and every user of any shared code the task may touch.
  - `  - Prove:` what to run for real and observe before deciding, over the whole scope the title names: reproduce it failing, call the real thing, watch it in the running app.
  - `  - Decide:` the questions the research must settle, answered under `Found:` once the task is done or raised as an open question to the owner, never answered when the plan is written.
  - `  - Found:` empty when the task is written; the session that does it writes what it read, what it proved, and each decision with its reason and its sources, as many `    - ` lines under `Found:` as that takes; the plan is where a task's findings live until the plan is archived.
  A task is a unit of research, never an instruction, and the plan is never the spec. The owner's examples live in the requirements and are the floor of the work, not its list: a title names the outcome as a whole (the capability, the property, the class of defect), never the examples, so `Every place that waits shows its own shape` and not a list of three cards; a `Decide:` line asks what the research must settle and names the examples as the minimum, never restates them as the answer; a `Prove:` line proves the whole, the examples among it. A title or a line that could only be done by doing what the owner said and nothing more is rewritten before the plan is saved. A task not yet done names no file, line, function, class, library symbol, change, priority or estimate: it names places to read (a feature, a folder in words, a package, a vendor's docs) and the questions to answer, so it holds no backticks and no line number. Every requirement is delivered by at least one task.
- `## Done when`: how to check the whole plan is done.

The first plan in `docs/active/` also needs its row in `AGENTS.md`: `` | `docs/active/` | Read it with the Read tool when the work continues a plan in progress | ``. Never point anything at `docs/archive/`.

## 4. Ask once, at a natural stop

When the task is done or the owner moves on, never in the middle of the work, ask in one message, one line per item:

`Record: <what, in one sentence> as <a rule in docs/guides/code.md | a new guide docs/guides/x.md | decision 0024 | a new plan docs/active/x.md | a requirement I found, for docs/active/x.md | 2 tasks ticked in docs/active/x.md | docs/active/x.md moved to the archive>?`

Write nothing before the owner answers.

## 5. On yes

1. Write it in the shape of what is already in that folder. A rule is one `**Do:**` line, an order, and one `**Why:**` line with the reason the owner gave, not one you made up. A decision holds `**Date:**`, `**Status:** Accepted`, `## Decision` and `## Why`. A plan follows step 3.
2. Name only paths and code names that exist.
3. Run the docs check, which fails on any path or code name that does not exist, and fix every line it names:

```bash
npm run conventions
```

## 6. On no

Take the owner's reason (ask for it in one line if they gave none) and add it to `docs/guides/docs.md` as the next rule under `## Rules`: the **Do:** says what not to record, the **Why:** is the owner's reason. Run its docs check. Do not ask again about the same kind of item.
