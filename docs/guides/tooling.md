# Tooling

## Rules

### 1. Copy the neighbour

**Do:** Add a command by copying `tooling/commands/generate.ts`, its line in `package.json` and its row in the table of `AGENTS.md`, a rule of ESLint by `tooling/eslint/rules/no-dash.ts`, its line in `tooling/eslint/scopes/own.ts` and `tests/tooling/eslint/rules/no-dash.test.ts`, a generated file by `tooling/generate/steps/wikiSlugs.ts` and its line in `tooling/generate/steps/generated.ts`, and a food table by `tooling/foods/config/sweden.ts`, `tooling/foods/packers/sweden.ts` and their lines in `packTable.ts` and `readerOf.ts`.
**Why:** The folder was a heap of scripts because each one was started from nothing; a copy of its neighbour stands in the right place, is typed, and is reached by the check from its first line.

### 2. A command says the way out

**Do:** Stop a command with `new Fault(what, wayOut)`: the first sentence names what is wrong, the second the command or the file that puts it right.
**Why:** Whoever starts it is mostly an agent that never read the script, and a stack trace sends it into the code instead of to the next step.

### 3. What has to be remembered is done by the machine

**Do:** Write a file made from others as a step of `npm run generate`, and never tell anybody to run a script after an edit: `npm run dev`, `npm run build` and `npm test` write the lists of routes, migrations and pages of the wiki again by themselves, and the check refuses an old one. They also place the emoji the app shows.
**Why:** A route missing on its list compiles, passes the tests of its service and answers nothing in the app.

### 4. TypeScript, with the reason for each exception

**Do:** Write everything here in TypeScript, run by `tsx`; only `eslint.config.mjs` stays JavaScript at the root, because ESLint and every editor look for it there, and `mobile/scripts/build-apk.sh` stays a shell script, because every line of it starts another program.
**Why:** Half of the scripts were JavaScript and three were Python; no check read their types, and the columns of the food tables were written once for the packer and once for the reader.

### 5. A new version of a food table

**Do:** Download it, run `npm run foods <table> <date> <download>`, write the date where the command says, run `npm run build seed`, and read what it says about a new group of foods before giving it a shelf.
**Why:** A group nobody placed would be guessed, and hundreds of foods would carry a wrong picture and lie on a wrong shelf on every phone.

### 6. A page changes only when somebody wanted it

**Do:** Read what `npm run draw` says after a change to a screen, put right what nobody asked for, and accept the rest with `npm run draw keep` in the same commit; draw again on the machine that shows a difference before accepting one you cannot explain.
**Why:** `tests/plugins/drawnPages.json` holds one hash for each page, language and state, so git shows a reviewer which pages changed; the pages themselves are 4 MB and stay in `.build/drawn/`, or are drawn again from the last commit. It takes 5 seconds and runs beside ESLint, which takes longer, so it is a part of `npm run check` and of the hook.

### 7. A drawing is the same every time

**Do:** Take the day, the time zone and random ids for the samples from `tooling/draw/steps/HeldWorld.ts`, and never filter a difference out of the comparison.
**Why:** A filter also hides the real change that looks like it, and an hour or an id that differs by itself teaches everybody to accept without reading.

### 8. What the drawn pages do not say

**Do:** Look at a changed stylesheet in the running app: the comparison reads elements, classes and words, and no style.
**Why:** The compiled stylesheet as one hash would change with every edit of a style and name no page, and git already shows that edit.

### 9. The cache of the development server has a limit

**Do:** When `npm run dev` is slow or large, look first at the size of `.next/dev/cache`: over the limit in `tooling/dev/config/devCache.ts` the command throws it away at its next start.
**Why:** Turbopack only adds to it: at 2.7 GB the first page took 25 seconds and 4 GB of memory, without any cache 7 seconds and 2.2 GB.

### 10. What the check for hearing and keyboard cannot see

**Do:** Try in the running app what has no size or colour in a drawing: that the outline of the focus is seen, that a touch target is large enough, and that a sheet opened by a tap reads well from its title on. A new rule of axe-core is planted in `tests/plugins/plantedAccessFaults.ts` or left out by name with its reason; a rule that is wrong in one place is narrowed in `tooling/access/config/accessRules.ts` and stays on for the rest.
**Why:** The pages are judged without a browser, and a rule that needs one answers "nothing found" there, which looks like a page in order.

### 11. An emoji is drawn anew in the library, never in the app

**Do:** Put a drawing into `data/emoji/` with `npm run emoji <name> <drawing.svg> <its theme.css>`; give the app one more emoji by its name in `src/frontend/config/ui/uiEmojis.ts` or `src/shared/enums/foodIcons.ts` and its line in `tooling/emoji/config/emojis.ts`. Each one the app shows needs a film whose end joins its beginning; a test names the one that has none.
**Why:** The names are stored in diaries and in the food tables, so a drawing must be replaceable without touching one; the app gets a still and a film of each, their colours worked out, because a picture in an `<img>` sees neither our theme nor our setting for less motion.
