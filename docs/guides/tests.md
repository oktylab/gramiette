# Tests

## Running

**Source:** `tooling/settings/vitest.config.ts`, `tests/plugins/`, `tests/setup.ts`

The commands are in `AGENTS.md`. A whole run also checks every convention of `tests/plugins/conventions/` and prints what it found after the tests that failed; a run of one file or folder does not.

A worker opens one real Postgres, from a copy in `.build/tests/` that is made again when a migration changes, and keeps it and the loaded app for all the files it runs. After a test the clock, the globals, the network, the drawn page and the database are as they were, so nothing has to be put back; a timer the app began ends with the window it was drawn in. All windows share the classes of their elements, so what a test changes there is changed with `stubElement`, which puts it back. The tests of a file run in another order each time; the run prints its seed, and `--sequence.seed=<number>` repeats it. A module that remembers between calls and a replaced package need a worker of their own, and each loads the app again.

A test starts at midday of `TODAY` in `tests/plugins/clock.ts`, and the clock goes on from there. An address no test named fails the test.

What never ends is ended: a page that still waits after ten seconds fails its test and says what for, and a run in which no file is done for a minute, or which takes more than 8 GB, stops and names the files it was at (`tests/plugins/runLimits.ts`).

## Where a behaviour is tested

**Source:** `tests/plugins/onPages.ts`, `tests/plugins/screen/`, `tests/plugins/it.ts`, `tests/plugins/ruledFunctions.json`

| What somebody would notice | Tested at | Stands in |
| --- | --- | --- |
| What a person sees, taps, types or is told | the whole page on the real engine: `page` and `app` of `tests/plugins/onPages.ts` | `tests/frontend/pages/<area>/` |
| What the engine keeps, answers or refuses, when no page shows it in a line or two | the endpoint: `app` of `tests/plugins/it.ts` | `tests/backend/<area>/` |
| A number or a format somebody outside the app decided, or a rule with more cases than a page can show | the function, with a line in `tests/plugins/ruledFunctions.json` | the path of the function |
| What the app does with the phone, the network or the disk | the folder that alone knows it, with a stand-in of `tests/plugins/stubs/` | the path of that folder |

`page` finds a button by its role and the name a screen reader says, and a field by its label, taps and types as a hand does, event by event (Testing Library), and goes on when nothing on the page is grey, asked or unsaved. `tap` with several names taps one after another, without waiting for what the first one starts. An open sheet covers the page: what lies under it cannot be tapped until the sheet is closed. `pull` moves a finger up or down and `swipe` to the side, and both take a function that checks what is shown before the finger is lifted. `back` is the way back of the phone. Pages change without motion, unless `wantsMotion` asks for it. With `tests/plugins/slowEngine.ts` answers come late, with `tests/plugins/phoneTrouble.ts` the phone has no room left, starts again or refuses once, with `pausesPassAtOnce` of `tests/plugins/stubs/windowTimers.ts` a job that waits a second or two runs at once. A page that draws itself again and again while it waits fails its test. So does one where a field shows a letter later than the key, or where something that was there turns grey again. What React complains about fails it too, and an answer that was refused, unless `mayBeRefused` says that the page is to show it. One page is drawn at a time; `new Screen('as on the phone')` draws the tabs, the sheets and the pages under each other, for a test of the way between them.

A component, a hook, a query, a repository, a helper and a table of settings have no test of their own. A drawn page has no sizes and no graphics chip, so a rule about those is a function of the third row.

A test file holds imports, fixtures and `describe(…)`, which names the page or the part, and every test stands in one. What a test needs is made by `tests/plugins/builders/`; what several tests of a file share is a fixture there, `const it = base.extend('name', ...)`; what files share is `Name.it.ts` beside them.

## Rules

### 1. Test what somebody would notice

**Do:** Say in one sentence who notices what when it breaks, and make that sentence the name of the test. When the sentence needs a function, a field, a class or a table, go up a row of the table above until it does not. When nobody would notice, write no test: a default, a copied field, that one function called another.
**Why:** 244 of 379 tests of the screens called a function one component used, and every such function that was renamed broke them, while a button that did nothing broke none.

### 2. A test walks through one behaviour, to its end

**Do:** Extend the test of a behaviour before beginning another. Go on as a person does: what is there, what is changed, what follows at once, what is kept, what undoing leaves, and check whole answers and whole sentences where they come. Begin a new test with another person, another state at the start or another reason to fail, not with another check.
**Why:** What somebody says about a day stood in 17 tests, one for a note of 1000 letters, one for the day life changed, one for each tag once; each made the day again, and the walk was read nowhere.

```ts
it('takes the goal with the weight that is typed, and refuses what no plan can reach', async ({ app, page }) => {
  await planned(app)
  await page.open('/settings/plan')
  await page.type('Goal weight', '80')
  expect(page.row('Goal'), 'above the weight of today').toBe('Gain weight')

  await page.type('Goal weight', '45')
  expect(page.text(), 'too light for the height').toContain('At least 50.4 kg for your height')
  await page.tap('Save')
  expect((await app.ask(goals.list, {})).current?.targetKg, 'which cannot be saved').toBe(60)
})
```

### 3. A failure says what broke

**Do:** Give a check a second argument where its line does not say why the value is right, and take `expect.soft` for outcomes that do not depend on each other.
**Why:** A long test stops at its first failure, and whoever reads it has only that line.

### 4. A table is for cases somebody outside decided

**Do:** Take `it.for` for a formula, a unit, a barcode or a label of another program, one row for each case that can fail alone. Put the ways to be refused into one test with a loop, and leave out a row that the same line of the app decides as the row above it.
**Why:** Rows are free to write: the date 2026-02-30 was refused in five files, and a missing id in 22, where `Router.sweep.test.ts` sends both to every endpoint.

### 5. More than the good path

**Do:** In the test of the behaviour also go through the refusal, the limit on both sides, the empty state, a missing value and the source that fails.
**Why:** The good path works on the day it is written; a diary is lost on the others.

### 6. Expected values are written by hand

**Do:** Write the expected number as a literal, worked out from the source of the rule, and give each step of the working a name when it is not obvious.
**Why:** A number copied from the code's own output can only prove that the code has not changed.

### 7. Nothing of ours is faked

**Do:** Stub only the network, the phone and the clock, with an answer recorded from the real service.
**Why:** A faked query or service agrees with whoever wrote it, and that is the part most likely to be wrong.

### 8. A slow test is looked into

**Do:** Keep a test of the engine under a tenth of a second, one of a page under half a second and the whole suite under half a minute: write many rows with one statement, open what is slow once per file, and never wait for a real clock. Close what a test opens: a second database comes from `onCopy`, which closes it, and a rule that needs types is judged in the small project of `tests/plugins/judged/`.
**Why:** A suite that takes minutes is run once a day, and a fault is then looked for among the changes of a day. A worker keeps what nobody closes: eleven databases of one file were over a gigabyte until the end of the run, and the types of the whole project another 700 MB.

### 9. A fixed fault leaves a check

**Do:** Before fixing a fault, make the test of its behaviour fail on it, where somebody noticed it, name the cause, fix it where it starts, and keep the check.
**Why:** The faults that came back are the ones nobody could see coming back.
