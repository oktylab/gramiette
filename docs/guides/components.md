# Shared parts and the look

## What this is

**Source:** `src/components/`

Quiet, ink on paper with one colour, one thing at a time. If a screen needs explaining, it is not finished.

## The families

**Source:** `src/components/`

| Family | Holds |
| --- | --- |
| `src/components/ui/` | what every screen is made of: Header, DetailHead, Card, Section, Row, SelectRow, SwipeRow, Fold, Segmented (2 to 4 views), Chips (choices), Switch, the fields, Stepper, IconButton, the pills for a day and a time, Sheet, Menu, Info, Empty, Bar, Stat, Icon, Flag, and Waits, Later and OwnPlace for what is on its way |
| `src/components/charts/` | the bar chart and the line chart, their axes and what a finger reads off them |
| `src/components/food/` | a food as a row, a picture, an amount, a sheet of facts, an editor; logging it, searching it, scanning it |
| `src/components/nutrients/` | the plate, the three nutrients that carry a colour, an amount that was eaten |
| `src/components/body/`, `src/components/energy/`, `src/components/activity/` | the weight, the pace and what is left of a day, an activity as a row and a picture |
| `src/components/shell/` | what lies around every page: the bar, the stack of pages, the first screen |
| `src/components/wiki/` | a source and a page of the wiki, wherever one is named |

`src/components/ui/` and `src/components/charts/` are taken whole from `@/components/ui` and `@/components/charts`; of the
other families a file is imported itself.

Only three things are typed into beside the search: NumberField, TextField and NoteField. A number has its unit in the
field behind it, an empty one shows 0 or what counts without it, and an empty text shows its name, or nothing where that
stands beside it. SumKeys lies on the keyboard while a field that `takesSums` is typed in.

## Colour

**Source:** `src/app/styles/colours.css`, `tests/app/designTokens.test.ts`

Every colour stands in that file, by what it is for; only the black and white of a shadow, a mask or the camera do not.

- Ink on paper. Everything is `--label`, `--label-2` (second voice) or `--label-3` (chevrons, "~"), on `--bg`, `--surface`, `--surface-2`, `--surface-3`.
- One colour of the app, picked by the person under Appearance; the yellow of the icon until then. `--acc` fills the one thing to do, a switch and what is chosen, under words in `--on-acc`. A line, a dot or a bar is `--acc-line`, a word `--acc-ink`: yellow is too light for those on a white page and is ink there. A new colour is a hue and a strength; check its words and lines in both themes.
- Three colours carry data: `--protein`, `--carbs`, `--fat`, always in that order and with their word beside them. The word takes `--protein-ink` and the like only where its colour is all that ties it to its part. A chart with one series is `--acc-line`; a second series is `--label-3` or dashed, never a new hue.
- Red (`--red-t`) only for deleting, a failure, and an allergen the person listed, with a word or icon beside it. No amber: what needs a decision says so and has a button. "Over target" is not a mistake: the part is full with a gap where the target was, the number stays ink.
- No coloured icon tiles, no coloured icons, no gradients, no glossy balls, no pills or dots as decoration. A flag (`Flag`), the picture of a food and the map have colours of their own.

## Type

**Source:** `src/app/styles/`

Hanken Grotesk, tabular figures. Sizes: 30 (main title), 20 (page title, sheet title), 24 to 52 (`.fig`, `.big`, the one number that matters), 76 for the one number of a running activity, which is read at arm's length, 16 (everything), 15 (chips, segments), 14 (second lines). Weights 400, 550, 600, 650. No capitals for emphasis, no text below 14.

## Words

**Source:** `tests/i18n/messages.copy.test.ts`

- Labels: 1 to 3 words. Second line: at most 60 characters, and only when it changes what someone does.
- One idea needs one place. Explanations live behind `<Info>` (2 or 3 sentences) and in the wiki.
- No em or en dashes as punctuation, no middle dots joining facts ("a · b · c"), no exclamation marks, no praise or blame. An estimate starts with "~".
- English and French are both written, never translated word for word.

## Layout

**Source:** `src/app/styles/`, `src/components/shell/`

- Page: `<Header>`, then blocks in `.cols > .col`. Phones get one column, from 840 px (or a phone on its side) two: main and support. `.cols.even` for equal halves. 20 px page padding (14 below 360 px), 10 px between cards, 28 px between sections.
- One screen, one job, one filled button. At most five blocks before scrolling ends; more goes one level down.
- Grids use `minmax(0, 1fr)`; text wraps or clamps (`.clamp`), numbers never break. No fixed widths except icons. Test 320 px, 200 % text, French, landscape 740 x 360, tablet.
- What floats (menus, the message with Undo, buttons on a map) is `--surface-raised`, solid, with a shadow and never a line around it.
- The bar floats, one pill without a line around it: four places and the add circle in the middle, all as pictures without names (each has its name for a screen reader). The place that is open is the filled form of its picture, the others are outlined, so only a picture with two clearly different forms can stand there. The message with Undo is the same pill, right over the bar, and only a button that must stay free (a form's, a sheet's, Pause and Finish) lifts it. Pages already have the padding for it (`--bar-space`, `--rail-space`). Anything fixed must use those. An activity that goes on lies as a pill on the bar of every other page, and the bar itself tells no state. The lit place is the one somebody came from (`rootBehind`). Scan, a new food, a new recipe and setup have no bar (`isTask` in `src/page/gestures/pages/tabs.ts`): they are tasks with their own end, and no space is kept for one. The last thing on a page brings no margin of its own.
- Copy limits (EN / FR characters): page title 18/22, section 22/28, row title 24/30, second line 48/60, button 18/24, toast 32/40, info 220/270. Too long means rewrite, not truncate.
- Empty state: a title and a button. A card that has nothing to say yet is not there: no drawn stand-in for a chart, no sentence on when it fills. What a line or a band means is behind the `Info` of its card.

## Motion

**Source:** `src/app/globals.css`, `src/page/gestures/spring.ts`

What a finger moved goes on as a spring from `src/page/gestures/spring.ts`, with the finger's speed, and can be caught again: sheets, row swipes, days, going back. What a tap started runs on one set in globals.css: `--fast` 140 ms (colour, fades), `--med` 240 ms (menus, folds, bars that move, everything that leaves), `--slow` 360 ms (pages that arrive), all on `--ease`. `--spring` only for a switch thumb, a pill, a check mark. Tabs are simply there (they stay open, `PageStack.tsx`), pages push, sheets rise, menus grow from their button, and each leaves the way it came, faster. Only `transform` and `opacity` move. Nothing loops, nothing staggers, a number that a finger or a button changes rolls to the next one (`Counter`), every other swaps at once, input is never blocked. Less motion turns movement into a 120 ms fade.

## What the checks hold

**Source:** `tests/plugins/conventions/components.ts`

| Check | What it refuses |
| --- | --- |
| `tests/plugins/conventions/components.ts` | a part of a family that only one feature uses |
| `tooling/eslint/layers.mjs` | a part that knows a feature, an import of ui or charts past their `index.ts` |
| `tooling/eslint/written-text.mjs` | a text written in a component instead of in `messages.ts` |

## Rules

### 1. A part is shared once two features use it

**Do:** Leave a part in its feature until a second one needs it, then move it to the family of its subject; add to `src/components/ui/` what is missing there instead of making it in a screen.
**Why:** Two copies of a row drift apart, and a shared part with one user is only a longer way to the same code.

### 2. A part takes values and tells what happened

**Do:** Give a part its props as an interface above it (`CardProps`), let it answer `ReactElement` or `null`, and let it say what was done by a function it is given.
**Why:** A shared part that decides what follows a tap can only stand in the screen it was written for.

### 3. No paragraphs

**Do:** Keep a text that stands on the screen by itself within 60 characters, and put anything longer behind `Info` (its key ends in `.info`) or in the wiki; `tests/i18n/messages.copy.test.ts` measures it.
**Why:** The owner threw out a whole version because each block explained itself, and a limit a check holds is one nobody argues with.

### 4. A missing value is never a dash

**Do:** Show 0 where nothing happened yet, an estimate with "~" where there is one, and leave the number out where 0 would be untrue; an empty field shows what counts without it. `tooling/eslint/no-dash.mjs` refuses a dash in any text of `src/`.
**Why:** A dash says neither "nothing" nor "not known", and the owner found it on half the screens.

### 5. Who waits sees what for

**Do:** Show `MovingMark` of `@/components/ui` in place of what comes, with one line under it, a word and, in bold, what it is about: the name of the file, or how many of how many are done. Which of its moves goes round is left to chance. Only the first screen of the app has no word.
**Why:** The logo alone in an empty sheet did not say whether a file was read or something was being saved.

### 6. Nothing is told by colour alone

**Do:** Put a word, a number or a shape beside every colour that means something, give every button without a word its name, and make every touch target 44 px or more.
**Why:** Some people see the three colours of food as one, and some hear the screen.
