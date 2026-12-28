# Tests

## What runs

**Source:** `tooling/vitest.config.ts`, `tests/conventions/run.ts`.

`npm test` runs the whole suite on a real Postgres in memory, one per file, two files at a time. `npm run conventions`
runs only the checks of the code's own rules; they stop a test run before its first test.
No test opens a browser. What a screen works out stands in a file beside it and is tested there; how it looks is seen in
pictures: `tooling/look/shots.mjs` fills the app with a month of sample data, takes them, and with `--check` names what is
cut, wraps, leaves the screen or has no name.

## Where things are

**Source:** `tests/setup.ts`, `tests/support/openApp.ts`.

A test stands in the folder of what it tests: `src/rules/energy/` is tested in `tests/rules/energy/`. `openApp()` in
`tests/support/openApp.ts` opens a database that is empty at the start of every test, asks an endpoint as the screens do
and checks the answer against its contract. `tests/support/` also starts the real worker and the database of an older
version; `tests/builders/` makes whole foods and people, of which a test names only what matters to it.
`tests/stubs/` stands in for what is not ours: the phone, its storage and the internet, where a test says what an address
answers, with a recorded answer from `tests/stubs/answers/` where there is one, and any other request fails the test.

## Rules

### 1. Test what a caller can see

**Do:** Drive the engine through its paths, or a rule through its exported function, and check what comes back and what a second call then says.
**Why:** A test that looks inside breaks when the code is moved, and passes when the answer is wrong.

### 2. More than the good path

**Do:** For each behaviour also test the refusal, the limit on both sides, the empty state, a missing value and the outside service that fails.
**Why:** The good path works on the day it is written; a diary is lost on the others.

### 3. Expected values are written by hand

**Do:** Write the expected number as a literal, worked out from the source of the rule, with the working in a comment when it is not obvious.
**Why:** A number copied from the code's own output can only prove that the code has not changed.

### 4. Nothing of ours is faked

**Do:** Stub only the network, with `network()` and an answer recorded from the real service, and let any other request fail the test.
**Why:** A faked query or service agrees with whoever wrote it, and that is the part most likely to be wrong.

### 5. A fixed fault leaves a test

**Do:** Before fixing a fault, write the test that shows it, and keep it.
**Why:** The faults that came back are the ones nobody could see coming back.

### 6. A convention is a check

**Do:** Add a rule about the code to `tooling/eslint/`, a ready-made one before one of our own, and a rule about docs, tests or licences to `tests/conventions/`. See it fail on a planted mistake, with a line that says how to fix it.
**Why:** A rule in a document is followed by whoever read it; a check is followed by everyone.
