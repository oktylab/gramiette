# Tests

## What runs

**Source:** `tooling/vitest.config.ts`, `tests/plugins/conventions/setup.ts`.

`npm test` runs everything, the checks of the code's own rules (`npm run conventions`) with it. Nothing stops it: what the
rules found stands at the end, after every test that failed. `npm test tests/services/diary/EntryService.test.ts` runs one file, a folder in its place runs that folder,
and both go without those checks. `npx vitest related src/rules/meals/water.ts --run --config tooling/vitest.config.ts`
runs what a file you changed can break.
No test opens a browser. How a screen looks is seen in pictures: `tooling/look/shots.mjs` takes them, and with `--check`
names what is cut, wraps, leaves the screen or has no name.

## Writing one

**Source:** `tests/plugins/it.ts`, `tests/plugins/app.ts`.

Look for the test that exists and extend it first: `src/services/diary/EntryService.ts` is tested by
`tests/services/diary/EntryService.test.ts`, and a topic of its own by `EntryService.last.test.ts` beside it. A new case
is often one more row of a table. There are three kinds, and the folder says which:

| Kind | Folders of `tests/` | How | Copy from |
| --- | --- | --- | --- |
| the app | `services` | take `app`, then `ask` an endpoint, or its `refusal` | `tests/services/days/DayService.test.ts` |
| one function | `rules`, `domain`, `config`, `core`, `i18n`, `features`, `components`, `page`, `app`, `tests/entrypoints/api/`, `tests/entrypoints/mark/` | call it with values, a table of cases with `it.each` | `tests/rules/nutrients/energyLooksInconsistent.test.ts` |
| the boundary | `clients`, `models`, `tooling`, `tests/page/native/`, `tests/entrypoints/worker/` | a recorded answer, a stand-in of the phone, an older phone's data | `tests/page/native/nativeScan.test.ts` |

A test file is laid out like this, and holds nothing else: imports and types, what its tests ask for by name, and one
`describe` for each behaviour, never one inside another, each group and each test under two lines of slashes (the fixer of
ESLint draws them). No constant, no function and no variable stands beside the tests.

```ts
import { describe, expect } from 'vitest'
import { days } from '@/contracts/days'
import { it as base } from '../../plugins/it'

/** `save(body)`: what the app then knows of `date` */
const it = base.extend('date', '2026-10-16').extend('save', ({ app, date }) => async (body: { note: string }) => {
  const { day } = await app.ask(days.save, { params: { date }, body })
  return day
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('save', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('takes the spaces off a note', async ({ save }) => {
    expect((await save({ note: '  Dinner out  ' })).note).toBe('Dinner out')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for(['soon', '2026-02-30'])('refuses the date %s', async (date, { app }) => {
    expect(await app.refusal(days.get, { params: { date } })).toBe('invalid_input')
  })
})
```

`app` comes from `tests/plugins/it.ts`: the engine, on a database that is empty at the start of the test. `ask` checks
each answer against its contract. A test starts at midday of `TODAY` in `tests/plugins/clock.ts`, and the clock goes on
from there. Nothing has to be put back: after a test the clock, the globals, the network and the database are as they
were. The tests of a file run in another order each time; the run prints its seed, and `--sequence.seed=<number>`
repeats it. An address no test named fails the test. A table of cases is `it.each`, or `it.for` when its tests ask for
something.

## Where things live

**Source:** `tests/plugins/it.ts`, `tests/plugins/builders/`, `tests/plugins/stubs/`.

A test file has nothing of its own but tests, so what one test needs, the next one finds. Search `tests/plugins/` first.

| Kind | Lives in | Examples |
| --- | --- | --- |
| a builder: makes a person, a food, an entry, a day | the file of its subject in `tests/plugins/builders/` | `plain` and `record` in `foods.ts`, `entryOf` in `diary.ts` |
| a boundary: answers in place of what is not ours | `tests/plugins/stubs/`, recorded answers in `tests/plugins/stubs/answers/` | `network()`, `stubPhone()`, `emptyStorage()` |
| the engine: opens, feeds or updates the app | `tests/plugins/` | `app` in `it.ts`, `app.stored(food)` for the id of a food, `updatedPhone()`, `startWorker()` |
| what several tests of a file share, a value or a thing they do | a fixture there, `const it = base.extend('name', …)`, with a line that says how it is called | `save` above |
| what the files of one subject share, once it is split by topic | `Name.it.ts` beside them, an `it` for the subject | `tests/services/diary/EntryService.it.ts` |
| what tests of several subjects share | `tests/plugins/it/` | `tests/plugins/it/profile.ts` |
| a check of the code or the tests | `tests/plugins/conventions/` | `layout.ts` |

## Why it is fast

**Source:** `tests/plugins/database.ts`, `tests/setup.ts`.

A worker opens one real Postgres, from a finished copy in `.build/tests/`, and keeps it and the loaded app for all the
files it runs. The copy is made again when a migration changes. The files with a worker of their own are the longest and
start first. Three things a test needs its own for: tables it alters
(`copyOf`), a module that remembers between calls, and a replaced package. The files of the last two stand with a reason
in `tooling/ownWorker.json`, and each loads the app again.

## What the checks hold

**Source:** `tests/plugins/conventions/run.ts`, `tooling/eslint/tests.mjs`.

| Check | What it refuses |
| --- | --- |
| `tests/plugins/conventions/kinds.ts` | an import that the kind of test has no business with, SQL included |
| `tests/plugins/conventions/names.ts` | a test not named after the file it tests, a file that never runs because of its name |
| `tests/plugins/conventions/layout.ts` | a constant, a function or a variable in a test file, anything but tests and their fixtures in a group |
| `tests/plugins/conventions/expected.ts` | an expected value made with the app's own code or constants, a check that passes whatever the app does |
| `tests/plugins/conventions/helpers.ts` | two helpers of one name, one that nobody uses, one that checks or decides |
| `tests/plugins/conventions/fixtures.ts` | a fixture that stands twice, that checks something, or that lives too far from its tests or too near |
| `tests/plugins/conventions/ownEndpoint.ts` | a test of a service that asks nothing this service answers |
| `tests/plugins/conventions/untested.ts` | a calculation in `src/rules/` that only a screen calls and no test |
| `tests/plugins/conventions/shape.ts` | a test over 30 lines, a file over 150 |
| `tests/plugins/conventions/suite.ts` | a mock or a spy on our own code, a stubbed `fetch`, a worker of its own without a reason |
| `tests/plugins/conventions/asked.ts` | an endpoint nobody asks, an error code nobody sees; only after a whole run |
| `tooling/eslint/tests.mjs` | snapshots, `toBeTruthy` and its like, counted calls, an `if` or `try`, the real clock (also in `tests/plugins/`), an unnamed error, a group in a group |
| `tooling/eslint/separators.mjs` | a group or a test without its two lines of slashes |

## Rules

### 1. Test what a caller can see

**Do:** Drive the engine through its endpoints, or a rule through its exported function, and check what comes back and what a second call then says. Give a rule a file of its own only for cases that its service cannot show in a line or two. Check: `kinds.ts`.
**Why:** A test that looks inside breaks when the code is moved, and passes when the answer is wrong. The same case tested at two levels is changed twice.

### 2. More than the good path

**Do:** For each behaviour also test the refusal, the limit on both sides, the empty state, a missing value and the outside service that fails. Check: `asked.ts`, for the codes.
**Why:** The good path works on the day it is written; a diary is lost on the others.

### 3. Expected values are written by hand

**Do:** Write the expected number as a literal, worked out from the source of the rule, with the working in a comment when it is not obvious. Check: `expected.ts`.
**Why:** A number copied from the code's own output can only prove that the code has not changed.

### 4. Nothing of ours is faked

**Do:** Stub only the network, the phone and the clock, with an answer recorded from the real service. Check: `suite.ts`.
**Why:** A faked query or service agrees with whoever wrote it, and that is the part most likely to be wrong.

### 5. A test stands alone

**Do:** Make what a test needs in the test or in a fixture, and share something made once only when no test changes it. `npx vitest run --config tooling/vitest.config.ts --sequence.shuffle` has to pass.
**Why:** A test that needs the one before it fails for a reason that is not its own, and hides the fault of the other.

### 6. A slow test is looked into

**Do:** Keep a test under a tenth of a second and the whole suite under twenty: write many rows with one statement, open what is slow once per file, and never wait for a real clock.
**Why:** A suite that takes minutes is run once a day, and a fault is then looked for among the changes of a day.

### 7. A fixed fault leaves a test

**Do:** Before fixing a fault, write the test that shows it, and keep it.
**Why:** The faults that came back are the ones nobody could see coming back.

### 8. A convention is a check

**Do:** Add a rule about the code to `tooling/eslint/`, a ready-made one before one of our own, and a rule about docs, tests or licences to `tests/plugins/conventions/`. See it fail on a planted mistake, with a line that says how to fix it.
**Why:** A rule in a document is followed by whoever read it; a check is followed by everyone.
