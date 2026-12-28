# Docs

## Rules

### 1. Only what the code cannot tell

**Do:** Write into `docs/` only what the code cannot show (a command, a reason, a duty, an order no check catches), once, and link to it.
**Why:** An overview of the code goes stale, and a rule the code contradicts makes the next reader pick one of the two at random.

### 2. One guide per kind of work, one way to it

**Do:** Put a guide in `docs/guides/`, with `## Rules` last, each rule with a **Do** and a **Why**, and point to it from either a file in `.claude/rules/` with the paths it covers or a row of `AGENTS.md`, never both.
**Why:** The rule file sends whoever opens those paths to one short page; two pointers drift apart, and none means nobody reads it.

### 3. Decisions are kept, not edited

**Do:** Write a choice that shaped the code as a numbered file in `docs/decisions/` with its date, status, decision and why, and replace it with a new one when it changes.
**Why:** The reason a road was not taken is lost from the code, and someone takes it again.

### 4. Plans say what to learn

**Do:** Write a task of a plan as an outcome, with what to read, prove and decide, naming no file or function, and archive the plan when it is done.
**Why:** A plan is written before the code was read, so a step that names the change is a guess the next session takes for proven.
