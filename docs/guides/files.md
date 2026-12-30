# How a file looks

**Source:** `tooling/eslint/strict.mjs`, `tooling/eslint/layers.mjs`, `tooling/eslint/one-thing.mjs`,
`tests/plugins/conventions/folders.ts`.

Body weights are the pattern. Copy the file of the same kind:

| Kind | File | Holds, and nothing beside it |
| --- | --- | --- |
| contract | `src/contracts/readings.ts` | the endpoints of one resource, their schemas, and the types read from those |
| handler | `src/entrypoints/api/readings.ts` | one line per endpoint: which method of which service answers |
| service | `src/services/body/ReadingService.ts` | one class: what the app does, in the order it happens |
| rule | `src/rules/body/morningReading.ts` | one calculation, its helpers below it, its constants above it |
| repository | `src/repositories/body/ReadingRepository.ts` | one class: questions to one table |
| table | `src/models/bodyReadings.ts` | one table and its two row types |
| words | `src/domain/body.ts` | closed lists, their types, small functions on them |
| numbers | `src/config/body.ts` | limits and defaults somebody could want to change |
| page | `src/app/(app)/progress/page.tsx` | which screen stands at this address |
| screen | `src/features/progress/body/BodyScreen.tsx` | one component: the parts in their order |
| part of a screen | `src/components/body/WeighSheet.tsx` | one component, with its own state and its own question |
| hook | `src/features/food/add/useSearching.ts` | one hook |
| numbers of one file | `src/components/charts/plot/DateNames.const.ts` | the constants of the component or hook beside it |
| what a screen works out | `src/features/progress/body/changeText.ts` | a function without React, so that a test can call it |
| texts | `src/features/progress/messages.ts` | each text as a pair, English and French |
| test of a service | `tests/services/body/ReadingService.test.ts` | what the endpoints answer and refuse |
| test of a rule | `tests/rules/body/morningReading.test.ts` | what the function returns, with numbers worked out by hand |

## A new endpoint

1. Write the contract: what is asked, what is answered, every refusal. An id goes through `ById('weight')`.
2. A new table gets a file of its own. `npm run db:generate` writes the migration.
3. Put each calculation into a rule, with its test.
4. Write repository and service, then the handler, one line per endpoint. `node tooling/build/gen.mjs` puts it on the list of routes.
5. Run `npm run check` and `npm test`.

## A new screen

1. Take the endpoint from its contract, or write that first.
2. Make a folder in `src/features/` with the screen, a file for each part, and `messages.ts`. `node tooling/build/gen.mjs`
   puts the texts on the list.
3. Ask with `useData`, inside of a `<Waits name="…">`, change with `ask` inside `save(...)` of `useSave()`, then `invalidate` the resource. What a change
   makes old elsewhere stands in `src/page/api/dependsOn.ts`.
4. Put what the screen calculates or words into a file without React, and test that.
5. Give it an address: a `page.tsx` in `src/app/` that only names the screen, and the screen begins with `'use client'`.
6. Look at it as `docs/guides/screens.md` says.

## The rest of the shape

- A service names whom it works with in its first lines: `private readonly readings = this.scope.use(ReadingRepository)`.
- A service and its endpoints say `list`, `save` and `remove`, unless they really do something else.
- More than one write goes through `this.transaction(async (tx) => ...)`, and in there everything is asked of `tx`.
- A row of the database never leaves the service. A private `toWeight(row)`, named after what it makes,
  picks the fields of the contract.
- A schema and its type share one name: `Weight`, and `WeightInput` for what is sent.
- Two lines of slashes stand above each class and method, and above each function when a file has several.
  `npm run tidy -- <file>` writes them.
- A component has its props as an interface above it (`CardProps`), at most seven hooks first, then its functions, then what
  it draws. More than about 80 lines, or a small function that draws: a part of it is a component of its own.
- A helper of a component or a hook has a file of its own name beside it. One that calculates goes to `src/rules/`.
- A folder of screens is one topic with at most 15 files; `index.ts`, `messages.ts` and `.const.ts` do not count.
- State that outlives a component is an object of a class with a name, held by its file; `useSyncExternalStore` reads it.
- Another folder is imported by `@/`, only a file beside this one by `./`.
- `app` in a test asks the way a screen does, on an empty database, and fails when an answer has a field too many or
  a refusal a code the contract does not name.

## Mistakes already made

| Mistake | Instead |
| --- | --- |
| A base class and a shared schema committed before anything used them | they enter with their first user |
| `as` to quiet the compiler about `rows[0]` | `one(...)` of the repository, or `written(...)` after a write |
| `/** */` above a function, and a header that said what the file is | nothing, or `//` with the reason |
| Shared fields put in front with `extend`, which changed the order in which wrong fields are reported | spread them where they stood: `...ReadingOrigin.shape` |
| Two missing fields written into three places by hand (`source`, `sourceApp`) | one function in the words, `originOf` |
| The limits 20 and 400 written in the schema and again in the service | one constant in the numbers, read by both |
| A moved file still named in a guide, a rule file, and a test that reads the sources | search the whole repository for the old path, with and without `src/` |
| "The answers are the same" said after a run on an old build | compare after the commit, on what is committed |
| `bind` in a test to save a line | a small function with a name |
| Two services that name each other in their first lines: making one makes the other, without end | the shared part becomes a third service both name, or the repository is asked directly |
| `Today` as the schema for any day of the diary: a day long past became today without a word | `Today` only where the phone means today, `CalendarDay` where a screen may ask for any day |
| A rule that imported the type of a contract | the rule has a type of its own, and a private `toRate(...)` of the service turns it into the answer |
| Two sums of the same numbers in another order, and an answer that differed in its last digit | keep the order of a sum when you move it, and compare old and new with random input |
| The day of a moment read with `toISOString()`: around midnight that is the day of UTC, not the person's | `query.date` of the contract for today, `dayOf(moment, dayStartHour)` for a moment that was stored |
| A component a layout imports lost its `'use client'` in a rewrite, and every page answered with an error | the convention `tests/plugins/conventions/clientEdge.ts` finds it now; open a page after touching a layout |
| A list of names exported again from an `index.ts`, so that everything was loaded with it | import from the file itself; an `index.ts` stands only where screens share parts, and names those |
| Two languages in two files, the second loaded later, and a first screen that waited for it | both in one pair, in the file of the feature |
| An address written as text, and a type of the answer that the caller claimed | the endpoint of the contract, which knows both |
| A value of the browser (`localStorage`, `Capacitor`) replaced by hand in each test | one stand-in in `tests/plugins/stubs/`, named after what it stands for |
| Names to look up: `answer(row)`, `one(row)`, `take` beside `save` | what it makes or demands (`toWeight`, `required`), and the same verb for the same thing |

## Rules

### 1. A file is called like what it holds

**Do:** Give each class a file with its name, and a file of functions the name of their subject. A list, a limit or a helper that a class needs goes to the words, the numbers or the rules.
**Why:** A helper beside a class is found by nobody else, gets written a second time, and is never tested alone.

### 2. A name before a comment

**Do:** Write a comment only for a reason, a unit, a source, or something outside that behaves oddly, above the line it is about. Rename the thing when the comment says what it is.
**Why:** Three of four comments here repeated the code, and nobody reads the fourth any more.

### 3. Narrow instead of casting

**Do:** Let a check, a schema or a default prove the type: `row ?? null`, `Map.get`, `find`, `safeParse`. The few casts stand in `src/core/` with their reason beside them.
**Why:** A cast is a promise the compiler stops checking, and it still holds when the thing under it has changed.

### 4. Nothing before somebody uses it

**Do:** Add a helper, a field or an export in the commit that needs it.
**Why:** The base class for services was first written two steps early, where no test and no caller could say whether it fits.

### 5. The answer stays the same

**Do:** Keep the codes, the status, the fields, their order and their values, and read the old handler for what it does with a missing value. Only the English detail of a refusal that no screen shows may change; list it as expected. A fault you find gets a commit of its own with a test.
**Why:** A screen compares a code or counts on a field, and in a step that changes a hundred files nobody sees which one broke it.

### 6. A limit is tested on both sides

**Do:** Test the last value that is taken and the first that is refused, the empty state, and the second deletion.
**Why:** The old test of measurements refused 180 % body fat, and nobody could have told whether the limit is 75 or 100.

### 7. No clever line

**Do:** Prefer the longer way that reads from top to bottom, and give a step its own name, above all in tests.
**Why:** The person who has to trust the code reads it once, like a pull request.
