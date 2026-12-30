---
name: record
description: Use when the session produced something a later session needs that the code cannot show (the owner corrected you, explained why something works the way it does, stated a fact about the app or its users, or chose between real options), when the owner starts, moves forward, finishes or drops work that spans several sessions, or when the owner types /record. Proposes recording it as a guide rule, a new guide, a decision or a plan update in docs/, writes it only when the owner says yes, and when the owner says no writes the reason down so later proposals follow it.
---

# Record

The docs are an `AGENTS.md` table of what to read when, and a `docs/` folder with `guides/`, `active/`, `archive/` and `decisions/`. `tests/plugins/conventions/docs/` checks the shape of all of them.

## 1. Read what the owner already decided about recording

Read `docs/guides/docs.md` with the Read tool. Its rules say what gets recorded and what does not, including every earlier "no" from the owner. Follow them over anything below.

## 2. Pick what each item is

Go through the session and keep only what the code cannot show. For each item, pick exactly one:

| The item is | It goes to |
| --- | --- |
| A rule or fact for work an existing guide covers | That guide in `docs/guides/`: a fact into the section whose **Source:** names its files, a rule as the next `### N. Title` under `## Rules` |
| The unit, the source or the reason of a number in `src/config/` | The table of its guide, one row for it |
| Knowledge for a kind of work no guide covers | A new guide `docs/guides/<name>.md`, plus its one pointer: a `.claude/rules/<name>.md` with `paths:` when the work touches a folder, else a row in `AGENTS.md` |
| A choice between real options whose reason the code cannot show and that outlives any plan (a service kept, a feature refused, a layer moved) | The next `docs/decisions/<NNNN>-<name>.md`; a choice a plan's task settles stays under that task's `Found:` |
| A guide rule or decision this session proved wrong | That rule rewritten, or a new decision superseding the old one |
| Work that spans several sessions (see step 3) | A plan in `docs/active/` |
| What changed for somebody who uses the app | `CHANGELOG.md`, under the next version |
| A fact about one machine or one person's setup (a missing tool, a local path, a port) | Never `docs/`, which is public: the memory folder named in your system-reminder, as a file with a line pointing to it in `MEMORY.md` |
| Something the code shows, or a check enforces (`tooling/eslint/`, `tests/plugins/conventions/`) | Nothing |

## 3. Plans: only real multi-session work

A plan keeps work that spans sessions on track. `docs/active/` stays small only if plans are rare and closed on time:

- **Create a plan** only when the work will take several sessions and has a "done when" someone can check. Never for work one session finishes. Read the plans in `docs/active/` first: when one has the same goal, add tasks there.
- **Update a plan** when this session finished tasks of it (tick them `- [x] ` and fill their `Found:` line) or found new ones (add them `- [ ] `). A task is finished when its change works and its checks pass.
- **Close plans** whenever you propose anything about plans: list each plan of `docs/active/` with its last change (`git log -1 --format=%cs -- docs/active/<name>.md`), and propose moving each finished one to `docs/archive/` under `> DO NOT FOLLOW: finished YYYY-MM-DD.`, and each abandoned one under `> DO NOT FOLLOW: dropped YYYY-MM-DD, because <the owner's reason>.`

A plan must let a new session do every task from the plan alone. It is written before the code was read, so it records what to learn and what to decide, never what to change. It holds, in this order:

- `# Title`, then `**Started:** YYYY-MM-DD`.
- `## Goal`: why and for whom, in two or three sentences.
- `## Sources`: one `- ` line per place the requirements came from, precise enough to find again.
- `## Requirements`: what must be true when the work is done, numbered `- **R1.** ...` in the order the sources give them, each one testable sentence in the source's own terms, with the exact numbers, names and words the owner gave. A requirement comes only from the owner; something you found yourself is proposed to the owner in step 4 and added only on a yes, ending with `(approved by the owner, YYYY-MM-DD)`.
- `## Open questions`: one `- ` line per question still waiting on someone, or `None.` A task that depends on one waits.
- `## Tasks`: `- [ ] T1. <the outcome as a whole> (R1, R3)`, numbered in the order the work depends on, each followed by four indented lines:
  - `  - Read:` everything that bears on the decision: the whole area of the code and its tests, the installed source of every library on the path, and every user of any shared code the task may touch.
  - `  - Prove:` what to run for real and observe before deciding, over the whole scope the title names.
  - `  - Decide:` the questions the research must settle, never answered when the plan is written.
  - `  - Found:` empty when the task is written; the session that does it writes what it read, what it proved, and each decision with its reason, as many `    - ` lines as that takes.
  The owner's examples are the floor of the work and not its list: a title names the outcome as a whole and never the examples. A task not yet done names no file, line, function or change, so it holds no backticks. Every requirement is delivered by at least one task.
- `## Done when`: how to check the whole plan is done.

The first plan in `docs/active/` also needs its row in `AGENTS.md`: `` | `docs/active/` | Read it with the Read tool when the work continues a plan in progress | ``. Never point anything at `docs/archive/`.

## 4. Ask once, at a natural stop

When the task is done or the owner moves on, never in the middle of the work, ask in one message, one line per item:

`Record: <what, in one sentence> as <a rule in docs/guides/screens.md | a new guide docs/guides/x.md | decision 0021 | a new plan docs/active/x.md | 2 tasks ticked in docs/active/x.md | docs/active/x.md moved to the archive>?`

Write nothing before the owner answers.

## 5. On yes

1. Write it in the shape of what is already in that folder. A rule is one `**Do:**` line, an order, and one `**Why:**` line with the reason the owner gave, not one you made up. A decision holds `**Date:**`, `**Status:** Accepted`, `## Decision` and `## Why`.
2. Name only paths and code names that exist, and say nothing twice.
3. Run `npm run conventions` and fix every line it names.

## 6. On no

Take the owner's reason (ask for it in one line if there was none) and add it to `docs/guides/docs.md` as the next rule under `## Rules`: the **Do:** says what not to record, the **Why:** is the owner's reason. Run the check, and do not ask again about the same kind of item.
