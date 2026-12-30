# Screens

## What this is

**Source:** `src/features/`

A screen is a folder of `src/features/`. How its parts look stands in `docs/guides/components.md`.

## A new screen

**Source:** `src/features/progress/`, `src/app/(app)/pages.tsx`

1. Take the endpoint from its contract, or write that first (`docs/guides/api.md`).
2. Make `src/features/<feature>/` with `<Name>Screen.tsx` and `messages.ts`; `node tooling/build/gen.mjs` puts the texts on
   the list. The screen begins with `'use client'`.
3. Give it an address: a `page.tsx` in `src/app/` that only names the screen, and a line in `src/app/(app)/pages.tsx`.
4. Ask with `useData` inside of `<Waits name="…">`, change with `ask` inside `save(…)` of `useSave()`, then `invalidate`.
5. Put what the screen calculates or words into a `subject.ts` without React, and test that.
6. Look at it at 320 and 390 px, on a tablet, in both languages and themes and with text at 200 %.

## What somebody does and what answers

**Source:** `src/components/ui/`, `src/page/app/`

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
| add | the round add button from anywhere, for the day that is shown: it opens on food, and a drink, the weight and an activity are one tap further. The plus on a meal or card is for that place. Both open the one sheet over the page (`addFood` in `src/page/app/addFood.ts`), with the bar still there; the button closes it again, and there is no cross |
| make one more | a tile for each kind over the list, naming what it makes; no menu that asks first |
| find a food | three lists, never mixed: Foods, Products, Mine. Typing is enough: no button asks a source, and each row has the small sign of its own (`SourceMark`) |
| save | small edits save themselves; forms have one filled button, in `SheetFoot` on a sheet and in `FormFoot` on a page |
| choose | up to 4: Segmented or Chips. More: SelectRow |
| explain | `Info`, then the wiki |
Every swipe has a button that does the same, Back closes the top sheet or menu first (`openThings`). Whatever lies over a page holds it still (`holdPage`).

## Data

**Source:** `src/page/api/`, `src/page/api/dependsOn.ts`

`src/components/body/WeighSheet.tsx` is the pattern.

| To | Do |
|---|---|
| show something | `useData(readings.list, { query })`: the answer, as if it were always there. Its type comes from the contract. Waiting and errors are not the part's business (see Waiting) |
| show what may come a moment later and moves nothing | `useLater(readings.list, { query })`: the answer or `undefined`, and nothing about why |
| change something | `ask(readings.save, { body })`, then `invalidate(readings)`. What else that makes old stands in `src/page/api/dependsOn.ts`, not in the screen |
| save with a button | `save(work)` of `useSave()`: the button waits, a failure is told at the bottom |
| save with a tap (a chip, a tab, a switch) | `useAtOnce(stored)`: it shows at once and is saved behind that, so quick taps are never lost. The settings do the same by `usePrefs()` |

## Waiting

**Source:** `src/components/ui/wait/`, `tooling/build/draw/`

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
- What is seen only at a certain address or after a tap is added to `tooling/build/draw/moments.tsx`, so that its shape is drawn too. The test says when that is missing.

## What the checks hold

**Source:** `tests/plugins/conventions/features.ts`

| Check | What it refuses |
| --- | --- |
| `tests/plugins/conventions/features.ts` | a feature without its screen, a feature that takes something from another, a file at the root of a feature that only one of its topics uses, a page of `src/app/` that does more than name a screen |
| `tooling/eslint/layers.mjs` | the router of Next, `Suspense` and the answers behind `useData` in a screen |
| `tests/app/(app)/pages.test.ts` | an address without its line in the table of pages |
| `tests/tooling/build/draw/drawAll.test.ts` | a page that shows nothing or only the logo while it waits, a place without a shape, a word in one, anything beside a place that appears with the answers |

## Rules

### 1. A screen is a feature folder

**Do:** Give each screen a folder in `src/features/`: at its root the screen, the sheets the layout opens, its texts and css and what its topics share, and one folder for each topic, never deeper. The file in `src/app/` only renders it.
**Why:** A screen can then be changed or taken out without touching a file every other screen shares.

### 2. No feature knows another

**Do:** Move what a second feature needs to its family in `src/components/`, and open another screen by its address.
**Why:** Four features took parts from the food screens, so nobody could change one of those and know what else would move.

### 3. Every action can be taken back

**Do:** Act at once and offer Undo in the toast; ask first only for what cannot be undone. The toast names the thing and says what happened to it ("Oats", "Added to Lunch"), and there is none where the screen shows it already: a star, a tick, a number that was saved.
**Why:** Logging happens many times a day, and a question on each one costs more than the rare mistake.

### 4. One home for each thing

**Do:** Give a function one place, and before adding a second button for it write down why the first is not enough; a swipe with its button, the round plus with the plus of a meal, and the way out of a dead end are the pairs that stand.
**Why:** The owner found 33 functions that opened from several places under other names, and could not tell which one was meant for what.

### 5. A sheet does not ask what the screen under it says

**Do:** Show the meal and the day once, at the top of Add, and let the button of the sheet name them ("Add to Lunch"); a sheet has its own pills only when nothing under it says where the food goes.
**Why:** The same two pills stood in seven sheets, each time somewhere else, and food went to the wrong meal.

### 6. A shape that waits is never written

**Do:** Put `Waits` around the part and let it ask with `useData`. No grey box, no typed height, no `if` for loading, no box for an error. ESLint refuses the ways around it, and `tests/tooling/build/draw/drawAll.test.ts` draws every page without a browser: it fails for a page that shows nothing or only the logo, for a place without a shape, for a word in one, and for anything beside a place that appears with the answers.
**Why:** Thirty heights were typed by hand and most were wrong, so pages jumped, and each new layout made them wrong again.

### 7. Real words never stand beside grey blocks

**Do:** Let a whole card be grey while it waits, its title too. Only the title of the page, its buttons and the bar are real.
**Why:** The owner saw cards with their titles written out and grey blocks below, and took it for a fault.

### 8. A tap opens the next page at once

**Do:** Open a page with `PageLink`, `openPage` or `goBack`, read the address with `usePath` and `useQuery`, and give a new page its line in `src/app/(app)/pages.tsx`; ESLint refuses the router of Next in a screen, and `tests/app/(app)/pages.test.ts` finds a page without a line. Work of the graphics chip that takes long goes on beside the app, and is asked for with `isReady`.
**Why:** Next lets everything else go before a change of page. While the map was loading, a tap on another tab was answered after up to 4 seconds.
