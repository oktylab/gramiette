# One way to wait

**Written:** 2026-12-30. **Status:** started, the owner asked for the plan and for the work. **Baseline:** 5dc380f, version 2.0.1.

## Goal

A tap answers at once. The title of the page, its buttons and the bar are there from the first moment. The cards and lists
are calm grey shapes in their real place and size, without a word in them, and the logo moves in the chart. The real thing
fades in when it comes. No page is ever empty, and nothing on a screen ever jumps. Whoever adds a card, a page or a sheet gets all of this by
writing nothing for it: no height, no copy of the card in grey, no `if` for loading.

## Where we are

Counted in the code, and measured with three months of data on a processor slowed down five times.

| What | Now |
| --- | --- |
| Places that ask for data | 67, in 51 files, each waits in its own way |
| Grey boxes with a height typed in by hand | 30. One said 320 px for a page of 750 |
| Parts that show nothing, or "empty", until the data is there | about 40, and then push what is under them |
| Errors drawn by hand | 22 |
| Hooks that keep the old answer until the next one comes | 4, each with code of its own |
| From a tap on the bar to the other screen, first time | 60 to 390 ms, and then two more changes of its height |
| The same, a screen that was open before | 30 to 220 ms |
| Start of the app | Today changes six times in 0.8 s after the logo has gone |

Three causes. A tap on the bar asks the router of the website, which asks for a file before anything changes. A screen begins
to ask only when it is opened. And the code of a card has to handle "not there yet" itself, so each one does it differently.

## How it will work

1. **A part asks and gets.** It reads its data as if it were always there. It has no case for loading and none for an error.
2. **A place waits.** One component is put around whatever should appear together: a card, a list, a page, a sheet. It shows
   the waiting look, the error with its button, and the fade. That is one line, with a name, and it can be moved anywhere.
   Around every page and every sheet there is one already, so a forgotten one is still no blank screen.
3. **The look is taken from the real thing, not typed.** It has the same elements with the same classes, with a bar for each
   text and one block for a chart, a ring or a photo. So the stylesheets give it the same size, in both themes, at any width
   and any text size, and a changed layout needs no change of a skeleton.
4. **Also the first time ever.** The build draws every page with sample data, without a browser, and the looks come with the
   app. From then on each phone remembers its own: as many meals and rows as this person has.
5. **What is quick shows no loading at all.** For the first moment only the frame stands there. The bars and the logo come
   when it takes longer, so nothing flashes.
6. **Something newer replaces something older without a gap.** Another day, range or search keeps what is there until all of
   the next is ready.
7. **Tabs are ready before they are tapped.** Once the first screen stands, the others are prepared behind it while the phone
   has nothing to do.

## Decisions

| Question | Decision | Why |
| --- | --- | --- |
| Skeletons written by hand, or real cards with sample data | Neither: taken from the real card | Both have to be changed with every layout, and neither knows that this person has seven meals |
| Look | All of a card is grey, its title too, and the small dim logo moves in the middle of its chart or ring | Real words beside grey blocks looked broken to the owner. Over the lines of a list a logo would be noise |
| How the logo moves in a card | One of its moves, done by the graphics part alone | A drawing worker for each card would make the wait longer |
| Waiting and errors | React's own way (Suspense), and one component of ours around it | It works in any depth, so parts can be moved and nested freely |
| Values that may come later (a star, a number at the end of a row) | Asked with another hook, whose name says so | It is a choice that can be seen, and the check knows it may move nothing |
| The start | The logo of the start stays until the first screen is whole, with a limit | One change instead of six |
| Layout | None changes | The owner wants it so |

## What holds it

| Rule | Held by |
| --- | --- |
| A screen has no loading case, no error box and no waiting look of its own | ESLint, while typing |
| A stylesheet asks for nothing that a waiting shape does not have | a test |
| What is remembered holds nothing the person wrote, and an old or broken memory does no harm | unit tests |
| Every page and every named place has a look, no word stands in one, and nothing beside a place changes when the answers come | a test that draws all pages in both languages without a browser |
| Every page, slowed down, at the first visit and at the next: waiting and real thing are equally large | a run in a browser, from time to time. It takes the pages from the folder of pages, so a new one is in it by itself |
| A tap on the bar changes the screen within one or two frames | the same run |

## Tasks

Each one ends with every check and every test, the run in the browser, and pictures in both themes.

1. **The ground.** One card of Progress waits, fails and appears in the new way, and is as high while it waits as after it.
   Prove it with a slow engine, with an error, and after a change of text size.
2. **Taps.** Every tap on the bar shows the other screen at once, visited before or not. Decide how pages further in open as
   fast. Prove that Back, the swipe back and the scroll position still do what they did.
3. **Start and Today.** The logo goes when Today is whole. Another day never empties the one that is shown.
4. **Progress** with all its pages and sheets.
5. **Food.** Adding, searching on the phone and online, the sheet of a food, scanning, the library, recipes.
6. **Activity.** The map, one that is over, one that goes on.
7. **You**, all settings, the wiki and the setup.
8. **What a tap starts.** Every button that saves, files, downloads and pictures wait in one way, without changing their size.
9. **The lock.** The rules above are switched on for all of the code, what they replace is deleted, and the guide of the
   screens says how to add a card in three lines.
