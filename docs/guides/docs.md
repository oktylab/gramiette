# Docs

## What the checks hold

**Source:** `tests/plugins/conventions/docs/`, `tests/plugins/conventions/run.ts`

| Check | What it refuses |
| --- | --- |
| `tests/plugins/conventions/docs/` | a document out of its shape, a path, a command or a name of the code that is not there, a guide no rule file points to, a check no guide names |

## Rules

### 1. Only what the code cannot tell

**Do:** Write a fact or a rule into `docs/` only when the code cannot show it (a command, a reason, a unit, a source, an order no check catches), once, and link to it.
**Why:** An overview of the code goes stale, and a rule the code contradicts makes the next reader pick one of the two at random.

### 2. Reasons live here and not in the code

**Do:** Give a thing a name that says what it is, and write why it is so into the guide of its folder; the code holds no comment, and `tooling/eslint/comments.mjs` refuses one.
**Why:** Three of four comments repeated the code, so nobody read the fourth, and a reason beside one line is not found by whoever works on the next.

### 3. A convention is a check

**Do:** Add a rule about one file to `tooling/eslint/`, a ready-made one before one of our own, and a rule about folders, docs, tests or licences to the module of its layer in `tests/plugins/conventions/`, which exports its `guide`, the `rules` it checks and `problems(root)`, and stands in `tests/plugins/conventions/run.ts`; plant the mistake once and see it fail with a line that says how to put it right.
**Why:** A rule in a document is followed by whoever read it, and a check is followed by everyone.

### 4. The schema of a document is checked, so copy one that is there

**Do:** Start a guide, a decision or a plan as a copy of its neighbour in the same folder, and run `npm run conventions` before going on.
**Why:** `tests/plugins/conventions/docs/` refuses any other shape, and it names the file, the line and what is wrong.

### 5. A decision is replaced and never rewritten

**Do:** Write a choice that shaped the code as the next number in `docs/decisions/`, and when it changes write a new one and set the old one to superseded.
**Why:** The reason a road was not taken is lost from the code, and someone takes it again.

### 6. Plans record what to learn, not what to do

**Do:** Write a task of a plan as an outcome, then what to read, to prove and to decide, naming a feature or a package and never a file, a function or a change; whoever does it fills in `Found:`.
**Why:** A plan is written before the code was read, so a step that names the change is a guess, and later sessions follow it as if it had been proven.

### 7. One guide per layer, read before the first line

**Do:** Give a new folder of `src/` its guide with numbered rules, its file in `.claude/rules/` that orders to read it, and its check, in one change; the guide names one file to copy, the reasons, and what the checks refuse.
**Why:** With one guide for all of `src/`, an agent that opened a service had read about colours, and learned the shape of a service from a check that failed.
