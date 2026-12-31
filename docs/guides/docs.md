# Docs

## Rules

### 1. Only what the code cannot tell

**Do:** Write a fact or rule into `docs/` only when the code cannot show it (a command, a reason, a unit, a source, an order no check catches) and no rule the code breaks; write each once and link to it.
**Why:** Overviews the agent can read from the code do not help it and go stale, and a rule the code contradicts makes the agent pick one of the two at random.

### 2. Adding a convention

**Do:** Add a rule about one file to `tooling/eslint/`, and a rule about folders, docs or tests as a module of `tests/plugins/conventions/` that exports the `guide` with its reasons, its `rules`, a set of `broken` files for each and `problems(root)`, and register it in `tests/plugins/conventions/run.ts`; no guide repeats what a check says itself.
**Why:** A rule in a document is followed by whoever read it, a check by everyone, and after a move two checks met no file any more and nothing said so until each had to fail on its broken files.

### 3. Plans record what to learn, not what to do

**Do:** Write a task of a plan as an outcome as a whole, then what to read, what to prove and what to decide, naming a feature or a package and never a file, a line, a function or a change, with the owner's examples as the minimum and never as the list; the session that does the task fills its `Found:` line.
**Why:** A plan is written before the code was read, so a step that names the change is a guess, and later sessions follow it as if it had been proven.
