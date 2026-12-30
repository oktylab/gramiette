# Screens

Quiet, ink on paper with one colour, one thing at a time. If a screen needs explaining, it is not finished.

## Colour
Every colour stands in `src/app/styles/colours.css`, by what it is for, and nowhere else.
- Ink on paper. Everything is `--label`, `--label-2` (second voice) or `--label-3` (chevrons, "~"), on `--bg`, `--surface`, `--surface-2`, `--surface-3`.
- One colour of the app, picked by the person under Appearance; the yellow of the icon until then. `--acc` fills the one thing to do, a switch and what is chosen, under words in `--on-acc`. A line, a dot or a bar is `--acc-line`, a word `--acc-ink`: yellow is too light for those on a white page and is ink there. A new colour is a hue and a strength; check its words and lines in both themes.
- Three colours carry data: `--protein`, `--carbs`, `--fat`, always in that order and with their word beside them. The word takes `--protein-ink` and the like only where its colour is all that ties it to its part. A chart with one series is `--acc-line`; a second series is `--label-3` or dashed, never a new hue.
- Red (`--red-t`) only for deleting, a failure, and an allergen the person listed, with a word or icon beside it. No amber: what needs a decision says so and has a button. "Over target" is not a mistake: the part is full with a gap where the target was, the number stays ink.
- No coloured icon tiles, no coloured icons, no gradients, no glossy balls, no pills or dots as decoration. A flag (`Flag`), the picture of a food and the map have colours of their own.

## Type
Hanken Grotesk, tabular figures. Sizes: 30 (main title), 20 (page title, sheet title), 24 to 52 (`.fig`, `.big`, the one number that matters), 76 for the one number of a running activity, which is read at arm's length, 16 (everything), 15 (chips, segments), 14 (second lines). Weights 400, 550, 600, 650. No capitals for emphasis, no text below 14.

## Words
- Labels: 1 to 3 words. Second line: at most 60 characters, and only when it changes what someone does.
- One idea needs one place. Explanations live behind `<Info>` (2 or 3 sentences) and in the wiki.
- No em or en dashes as punctuation, no middle dots joining facts ("a · b · c"), no exclamation marks, no praise or blame. An estimate starts with "~".
- English and French are both written, never translated word for word.

## Layout
- Page: `<Header>`, then blocks in `.cols > .col`. Phones get one column, from 840 px (or a phone on its side) two: main and support. `.cols.even` for equal halves. 20 px page padding (14 below 360 px), 10 px between cards, 28 px between sections.
- One screen, one job, one filled button. At most five blocks before scrolling ends; more goes one level down.
- Grids use `minmax(0, 1fr)`; text wraps or clamps (`.clamp`), numbers never break. No fixed widths except icons. Test 320 px, 200 % text, French, landscape 740 x 360, tablet.
- What floats (menus, the message with Undo, buttons on a map) is `--surface-raised`, solid, with a shadow and never a line around it.
- The bar floats, one pill without a line around it: four places and the add circle in the middle, all as pictures without names (each has its name for a screen reader). The place that is open is the filled form of its picture, the others are outlined, so only a picture with two clearly different forms can stand there. The message with Undo is the same pill, right over the bar, and only a button that must stay free (a form's, a sheet's, Pause and Finish) lifts it. Pages already have the padding for it (`--bar-space`, `--rail-space`). Anything fixed must use those. An activity that goes on lies as a pill on the bar of every other page, and the bar itself tells no state. The lit place is the one somebody came from (`rootBehind`). Scan, a new food, a new recipe and setup have no bar (`isTask` in `src/page/gestures/pages/tabs.ts`): they are tasks with their own end, and no space is kept for one. The last thing on a page brings no margin of its own.
- Copy limits (EN / FR characters): page title 18/22, section 22/28, row title 24/30, second line 48/60, button 18/24, toast 32/40, info 220/270. Too long means rewrite, not truncate.
- Empty state: a title and a button. A card that has nothing to say yet is not there: no drawn stand-in for a chart, no sentence on when it fills. What a line or a band means is behind the `Info` of its card.

## Parts (`src/components/ui`)
Everything comes from the index, `@/components/ui`, one part per file. Header, DetailHead, Card, Section, Row, SelectRow, Fold, SwipeRow, Segmented (2 to 4 views), Chips (choices), Switch, NumberField, TextField and NoteField (the only three things that are typed into, beside the search; a number has its unit in the field behind it, and an empty one shows 0 or what counts without it; an empty text shows its name, or nothing where that stands beside it), Stepper and AmountStepper (a NumberField between two buttons), SumKeys (lies on the keyboard while a field that `takesSums` is typed in), IconButton, DatePill, TimePill, FormFoot, Sheet, Menu, Info, Empty, Bar, Stat, Icon, Flag. What is on its way waits in `Waits`, `Later` or `OwnPlace` (see Waiting). `toast()` and `confirm()` come from `src/page/app/`. Missing something? Add it there, not in a screen.

## Interaction
| To | Do |
|---|---|
| open one thing | tap the row: a page if it has its own life, a sheet if it is a quick look or edit |
| do the one other thing | `IconButton`: a menu needs two entries |
| sort, filter or arrange | nothing: one good order. A search stands over a long list |
| act on one thing | `Menu` (the three dots), beside the title of a sheet too: remove, move, put back. Its end holds only the buttons that answer the sheet, and none stands loose above them. |
| explain a setting | in the sheet that changes it, or behind the `Info` of a switch. Under a row stands only what is wrong with it |
| save a form | the button is there once something changed |
| open a sheet on a sheet | nothing to do: `overlays.css` shades the one behind and gives the new one a shadow |
| choose the days | one choice for all of Progress (`useRange`), in the head of each page that counts days |
| look through | the answer first (a sentence or a number), then the chart or list behind it |
| delete | the last row of the three dots of the page or sheet it opens, never on a row of a list or a form, but for a row that opens nothing. A page that is a picture with a card (an activity) has no dots: what changes it stands at the end of its card, delete last. At once, with Undo in the toast. `confirm()` only when it cannot be undone |
| add | the round add button from anywhere, for the day that is shown: it opens on food, and a drink, the weight and an activity are one tap further. The plus on a meal or card is for that place. Both open the one sheet over the page (`addFood` in `src/page/app/add/`), with the bar still there; the button closes it again, and there is no cross |
| make one more | a tile for each kind over the list, naming what it makes; no menu that asks first |
| find a food | three lists, never mixed: Foods, Products, Mine. Typing is enough: no button asks a source, and each row has the small sign of its own (`SourceMark`) |
| save | small edits save themselves; forms have one filled button, in `SheetFoot` on a sheet and in `FormFoot` on a page |
| choose | up to 4: Segmented or Chips. More: SelectRow |
| explain | `Info`, then the wiki |
Every touch target is 44 px or more, every swipe has a button that does the same, Back closes the top sheet or menu first (`openThings`). Whatever lies over a page holds it still (`holdPage`).

## Data
`src/components/body/WeighSheet.tsx` is the pattern.

| To | Do |
|---|---|
| show something | `useData(readings.list, { query })`: the answer, as if it were always there. Its type comes from the contract. Waiting and errors are not the part's business (see Waiting) |
| show what may come a moment later and moves nothing | `useLater(readings.list, { query })`: the answer or `undefined`, and nothing about why |
| change something | `ask(readings.save, { body })`, then `invalidate(readings)`. What else that makes old stands in `src/page/api/dependsOn.ts`, not in the screen |
| save with a button | `save(work)` of `useSave()`: the button waits, a failure is told at the bottom |
| save with a tap (a chip, a tab, a switch) | `useAtOnce(stored)`: it shows at once and is saved behind that, so quick taps are never lost. The settings do the same by `usePrefs()` |

## Waiting
Whoever adds a card writes this, and nothing else for the time before its data is there:

```tsx
<Waits name="progress.weight">
  <WeightCard />
</Waits>
```

`WeightCard` asks with `useData` and has no case for "not there yet". Until its answers come the same card stands there in grey: the build draws every page with samples and turns the text of each place into bars, its charts and photos into blocks, with the same elements and classes, so the stylesheets give it the same size. The phone then remembers how the place looked with this person's data. A changed layout, a moved card or a new one needs nothing more.

| Around | Take |
|---|---|
| a card, a list, whatever appears together | `Waits`, with a name of its own |
| a small thing that moves nothing when it comes, as the end of a title | `Later`; what is known at once goes into `instead` |
| what waits alone inside something that stays in use, as the results under a search field | `OwnPlace`. Every sheet has one already |

- The title of the page, its buttons and a field that is typed into stand outside of a place.
- The shapes are there from the first picture, with no delay and no fade, and nothing on a page fades in by a CSS animation of its own: a tab is shown and hidden, so that would play again on every visit and leave a hole each time.
- A part that opens a sheet asks inside of the sheet, or stands in `Later`: otherwise the page under it waits.
- A box for a chart gets its height in `style`, a picture of many elements (a map) `data-picture`.
- What is seen only at a certain address or after a tap is added to `tooling/look/draw/moments.tsx`, so that its shape is drawn too. The test says when that is missing.

## Motion
What a finger moved goes on as a spring from `src/page/gestures/spring.ts`, with the finger's speed, and can be caught again: sheets, row swipes, days, going back. What a tap started runs on one set in globals.css: `--fast` 140 ms (colour, fades), `--med` 240 ms (menus, folds, bars that move, everything that leaves), `--slow` 360 ms (pages that arrive), all on `--ease`. `--spring` only for a switch thumb, a pill, a check mark. Tabs are simply there (they stay open, `PageStack.tsx`), pages push, sheets rise, menus grow from their button, and each leaves the way it came, faster. Only `transform` and `opacity` move. Nothing loops, nothing staggers, a number that a finger or a button changes rolls to the next one (`Counter`), every other swaps at once, input is never blocked. Less motion turns movement into a 120 ms fade.
Pressed: `src/page/gestures/Press.ts` does it for every button, link and row; a screen writes no `:active`. A thing with a shape gets a thin layer in that shape, a row across its card gets it edge to edge, bare words dim, and a segment or a tab takes the colour it is about to have.
Haptics (`haptic(kind)`): `done` when something was logged, taken, undone or scanned, `failed` when it was not, `on` and `off` for a switch, `passed` when a swipe is far enough to act, `step` for a held plus and for each day that rolls by. Nothing for pages, tabs, sheets and menus.

## Rules

### 1. No paragraphs

**Do:** Keep a text that stands on the screen by itself within 60 characters, and put anything longer behind `Info` (its key ends in `.info`) or in the wiki; `tests/i18n/messages.copy.test.ts` measures it.
**Why:** The owner threw out a whole version because each block explained itself, and a limit a check holds is one nobody argues with.

### 2. A screen is a feature folder

**Do:** Give each screen a folder in `src/features/` with its parts, its `messages.ts` and its css, and let the file in `src/app/` only render it.
**Why:** A screen can then be changed or taken out without touching a file every other screen shares.

### 3. Parts are shared once two screens use them

**Do:** Take buttons, rows, sheets and menus from `src/components/ui/`, add what is missing there, and leave a part in its feature until a second one needs it. Check: `tests/plugins/conventions/folders.ts`.
**Why:** Two copies of a row drift apart, and a shared part with one user is only a longer way to the same code.

### 4. Look at it, and measure it

**Do:** Run `node tooling/look/shots.mjs <folder> <paths>` at 320 and 390 px, on a tablet, in both languages and themes and with text at 200 %, look at the pictures, and leave no finding of `tooling/look/measure/` in its output.
**Why:** A word that touched the edge of its pill went out in a control used on twenty screens; French is a third longer, and nobody sees two pixels until the owner does.

### 5. Every action can be taken back

**Do:** Act at once and offer Undo in the toast; ask first only for what cannot be undone. The toast names the thing and says what happened to it ("Oats", "Added to Lunch"), and there is none where the screen shows it already: a star, a tick, a number that was saved.
**Why:** Logging happens many times a day, and a question on each one costs more than the rare mistake.

### 6. One home for each thing

**Do:** Give a function one place, and before adding a second button for it write down why the first is not enough; a swipe with its button, the round plus with the plus of a meal, and the way out of a dead end are the pairs that stand.
**Why:** The owner found 33 functions that opened from several places under other names, and could not tell which one was meant for what.

### 7. A sheet does not ask what the screen under it says

**Do:** Show the meal and the day once, at the top of Add, and let the button of the sheet name them ("Add to Lunch"); a sheet has its own pills only when nothing under it says where the food goes.
**Why:** The same two pills stood in seven sheets, each time somewhere else, and food went to the wrong meal.

### 8. A missing value is never a dash

**Do:** Show 0 where nothing happened yet, an estimate with "~" where there is one, and leave the number out where 0 would be untrue; an empty field shows what counts without it. `tooling/eslint/no-dash.mjs` refuses a dash in any text of `src/`.
**Why:** A dash says neither "nothing" nor "not known", and the owner found it on half the screens.

### 9. Who waits sees what for

**Do:** Show `MovingMark` of `@/components/ui` in place of what comes, with one line under it, a word and, in bold, what it is about: the name of the file, or how many of how many are done. Which of its moves goes round is left to chance. Only the first screen of the app has no word.
**Why:** The logo alone in an empty sheet did not say whether a file was read or something was being saved.

### 10. A shape that waits is never written

**Do:** Put `Waits` around the part and let it ask with `useData`. No grey box, no typed height, no `if` for loading, no box for an error. ESLint refuses the ways around it, and `tests/tooling/look/draw/drawAll.test.ts` draws every page without a browser: it fails for a page that shows nothing or only the logo, for a place without a shape, for a word in one, and for anything beside a place that appears with the answers.
**Why:** Thirty heights were typed by hand and most were wrong, so pages jumped, and each new layout made them wrong again.

### 11. Real words never stand beside grey blocks

**Do:** Let a whole card be grey while it waits, its title too. Only the title of the page, its buttons and the bar are real.
**Why:** The owner saw cards with their titles written out and grey blocks below, and took it for a fault.

### 12. A tap opens the next page at once

**Do:** Open a page with `PageLink`, `openPage` or `goBack`, read the address with `usePath` and `useQuery`, and give a new page its line in `src/app/(app)/Screens.const.tsx`; ESLint refuses the router of Next in a screen, and `tests/app/(app)/Screens.test.ts` finds a page without a line. Work of the graphics chip that takes long goes on beside the app, and is asked for with `isReady`.
**Why:** Next lets everything else go before a change of page. While the map was loading, a tap on another tab was answered after up to 4 seconds.
