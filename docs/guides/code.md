# Code

## Where a thing goes

**Source:** `tooling/eslint/layers.json`, `tests/plugins/conventions/places.ts`

Find the first line that fits, and read the guide of that folder before writing there.

| What it is | Folder | Guide |
| --- | --- | --- |
| a word, a closed list or the shape of a thing the whole app speaks of | `src/domain/` | `docs/guides/rules.md` |
| a number or a default somebody could want to change | `src/config/` | `docs/guides/rules.md` |
| a calculation that takes and gives only words and numbers of the app | `src/rules/<area>/` | `docs/guides/rules.md` |
| what may be asked, what is answered, what is refused | `src/contracts/` | `docs/guides/api.md` |
| which service answers it | `src/entrypoints/api/routes/` | `docs/guides/api.md` |
| what the app does, in the order it happens | `src/services/<area>/` | `docs/guides/services.md` |
| a question to a table, and the table | `src/repositories/<area>/`, `src/models/` | `docs/guides/database.md` |
| one outside service or published table | `src/clients/<provider>/` | `docs/guides/data.md` |
| the worker, its storage, the moving mark | `src/entrypoints/`, `src/core/` | `docs/guides/engine.md` |
| something every page needs and only a page has: storage, gestures, the phone, asking | `src/page/<system>/` | `docs/guides/page.md` |
| a drawing on the map | `src/map/` | `docs/guides/map.md` |
| a part two features show | `src/components/<family>/` | `docs/guides/components.md` |
| a screen, and all that only this screen has | `src/features/<feature>/` | `docs/guides/screens.md` |
| an address | `src/app/` | `docs/guides/screens.md` |

## What a file is

**Source:** `tooling/eslint/file-kind.mjs`

The name of a file says its kind, and its kind says what it may show to other files:

| Name | Shows | Keeps to itself |
| --- | --- | --- |
| `Part.tsx` | one component of that name, and its props where another file needs them | the hooks, functions and numbers only it uses, never a second component |
| `useThing.ts` | one hook of that name, and the types of its answer | its helpers and numbers |
| `Thing.ts` | one class of that name, and the one object of it the app shares | its helpers and numbers |
| `subject.ts` | the functions, types and numbers of one subject, without React | what only they use |
| `messages.ts` | the texts of a feature or a family, each a pair of English and French | nothing |
| `index.ts` | the parts of a family in `src/components/` that others may take | nothing |
| `pages.tsx` | a table from an address to its screen | nothing |

## What the checks hold

**Source:** `tests/plugins/conventions/run.ts`, `tooling/eslint/config.mjs`

| Check | What it refuses |
| --- | --- |
| `tests/plugins/conventions/places.ts` | a file or a folder where `src/` has no place for it, a folder over 15 files |
| `tests/plugins/conventions/circles.ts` | files that import each other in a circle |
| `tests/plugins/conventions/origins.ts` | code or data of others that `NOTICE.md` does not name |
| `tooling/eslint/file-kind.mjs` | a file that shows more than its kind, a name that could stand in any folder, a second component or class in a file, a component that asks for more than seven hooks |
| `tooling/eslint/layers.mjs` | an import up the layers, from another feature, past the `index.ts` of a family, or by `../` |
| `tooling/eslint/comments.mjs` | a comment |
| `tooling/eslint/separators.mjs` | a class, a method or one of several functions without its two lines of slashes |
| `tooling/eslint/no-dash.mjs` | a dash in a text |
| `tooling/eslint/strict.mjs` | a cast, `any`, `!`, a file over 400 lines, a function over 60, a fourth level, a fifth argument, state in a module |

## Rules

### 1. What one file uses lives in that file

**Do:** Keep a constant, a type, a helper or a hook in the file of its only user, without `export`; give it a file of its own when a second file needs it, a test calls it, or its file passes 250 lines. A component and a class always have a file of their own.
**Why:** 908 of 981 shared constants had one user, so whoever read a screen had to open four files to learn one number, and the next one was put wherever there was room.

### 2. A file is called after its subject

**Do:** Name a file after what it is about (`readings to keep`, `day line`), and a class, a hook or a component file exactly like what it shows; never `utils`, `helpers`, `logic`, `hooks`, `constants`, `types`, `common` or `shared`.
**Why:** A name every folder could have says nothing about what belongs in it, so such a file takes everything, and is searched by nobody before the same thing is written again.

### 3. Imports go one way

**Do:** Import only from the layers below, by `@/`, and from a file beside this one by `./`; what a lower layer needs from above is passed in as an argument.
**Why:** A call back up is a circle, and a circle is why something breaks in a place nobody touched.

### 4. No comments

**Do:** Give a thing a name that says what it is, and write a reason, a unit or a source into the guide of its folder. Only the lines of slashes and a switch for a tool, with its reason, stand in the code.
**Why:** Three of four comments here repeated the code, so nobody read the fourth.

### 5. One thing is said once

**Do:** Search for the thing before writing it, by what it does and not by its name, and extend the one that nearly fits; a second copy is replaced by the first in the same change.
**Why:** The energy left today was worked out in three places, and a fault put right in one of three copies stays in the other two.

### 6. Narrow instead of casting

**Do:** Let a check, a schema or a default prove the type: `row ?? null`, `Map.get`, `find`, `safeParse`. The few casts stand in `src/core/`, each with its reason.
**Why:** A cast is a promise the compiler stops checking, and it still holds when the thing under it has changed.

### 7. Nothing before somebody uses it

**Do:** Add a helper, a field, a base class or an export in the change that needs it, and delete it with its last user.
**Why:** The base class for services was first written two steps early, where no test and no caller could say whether it fits.

### 8. No clever line

**Do:** Prefer the longer way that reads from top to bottom, give a step its own name, and put what matters first: imports, types, numbers, the thing the file is named after, its helpers.
**Why:** The person who has to trust the code reads it once, like a pull request.

### 9. No state in a module

**Do:** Hold what outlives a call in an object of a class with a name, kept by its file; a screen reads it with `useSyncExternalStore`.
**Why:** A variable of a module is seen by nobody, and it carries one test into the next.

### 10. A move leaves nothing behind

**Do:** After moving or renaming, search the whole repository for the old path and the old name, with and without `src/`, and move the test with its file.
**Why:** A moved file was still named in a guide, a rule file and a test that reads the sources.

### 11. A change of shape changes nothing else

**Do:** Keep codes, fields, their order, the order of a sum and every text as they were, compare old and new on real input, and give a fault you find a change of its own with a test.
**Why:** Two sums of the same numbers in another order differed in their last digit, and among a hundred changed files nobody sees which one did it.
