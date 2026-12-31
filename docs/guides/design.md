# Design

## The look

**Source:** `src/frontend/styles/`

Quiet, ink on paper with one colour, one thing at a time. If a screen needs explaining, it is not finished.

- **Ink:** `--color-label` for text, `--color-label-2` for a second voice, `--color-label-3` for chevrons and "~". No coloured icons or tiles, no gradients, no pills or dots as decoration; only a flag, the picture of a food and the map have colours of their own.
- **The one colour** is picked by the person, the yellow of the icon until then. `--color-accent` fills the one thing to do, a switch and what is chosen; a line or a dot is `--color-accent-line` and a word `--color-accent-text`, because yellow is too light for those on a white page and is ink there.
- **Food:** `--color-protein`, `--color-carbs` and `--color-fat`, always in that order with their word beside them. They were made equally bright, so check all three side by side for colour-blind eyes before changing one. A second line of a chart is grey or dashed, never a new colour.
- **Red** only for deleting, a failure and an allergen the person listed. Over a target is no mistake: the part is full, with a gap where the target was, and the number stays ink.
- **Type:** Hanken Grotesk with tabular figures, 16 px for everything, 14 for second lines and nothing smaller, 20 and 30 for titles, 24 to 52 for the one number that matters, 76 for that of a running activity, which is read at arm's length. No capitals for emphasis.
- **Motion:** what a finger moved goes on as a spring with the speed of the finger and can be caught again; what a tap started leaves the way it came, faster. Only `transform` and `opacity` move, nothing loops, input is never blocked, and less motion turns movement into a short fade.
- **The bar** has pictures without names, the open place filled and the others outlined, so only a picture with two clearly different forms can stand there. Scan, a new food, a new recipe and the setup have none: they are tasks with an end of their own. Whatever is fixed at the bottom or the side keeps the room of `--spacing-bar` and `--spacing-rail` free.
- **The phone shakes** when something was logged, taken, undone or scanned or failed, for a switch, when a swipe is far enough to act, and for each step of a held plus; never for pages, tabs, sheets and menus.

## What answers what somebody does

**Source:** `src/frontend/components/ui/`

| To | There is |
| --- | --- |
| open one thing | the row itself: a page when the thing has a life of its own, a sheet for a quick look or edit |
| act on one thing | three dots beside its title, or a button when there is only one thing to do |
| delete | the last of the three dots of the page or sheet the thing opens, never on a row of a list; an activity, which is a picture with a card, has it at the end of the card |
| add | the round button from anywhere, for the day that is shown, and the plus of a meal for that meal |
| make a food or a recipe | a tile for each over the list, and no menu that asks first |
| find a food | three lists that never mix: Foods, Products, Mine; typing is enough, and each row has the sign of its source |
| sort or filter | nothing: one good order, and a search over a long list |
| choose | up to 4: all of them side by side; more: a row that opens them |
| choose the days | one choice for all of Progress |
| save | nothing for a small edit; one filled button for a form, there once something changed |
| look through | the answer first, a sentence or a number, then the chart or the list behind it |
| have it explained | `Info`, then the wiki |

## Lines that look odd

**Source:** `src/frontend/styles/`

| Where | Why it is so |
| --- | --- |
| the space of the status bar is the larger of two values | some Android web views draw under it and still say that `env()` is 0 |
| a sheet is a hair see-through | what is solid to Chromium counts as solid in its round corners too, and those stay undrawn |
| the pane behind a swiped row is one pixel smaller | a row 58.4 px high shows its pane as a line |
| the rules for less motion stand twice | a media query and a class cannot share one |
| the tokens stand in `@theme` inside the layer `theme` | outside it Tailwind writes them over every layer, and the light theme and the accents change nothing |
| some tokens name themselves in `@theme reference inline` | a part of a page can have an accent of its own, so their value is worked out on the element and not once for all |
| what changes with the screen, as `--spacing-rail`, has its value in `:root` and not in `@theme` | the check would take it for the number it begins with, and write `inset-rail` for `inset-0` |
| the forced rules of a press and of less motion stand in the lowest layer | among forced rules the first layer wins, so no utility beats them |
| the text of a number field stands there a second time, unseen | the field cuts the last figure of a large, tight number; the copy gives the width |
| the grey shapes have no soft start, and nothing on a page fades in by itself | whoever is quick would see an empty page, and a tab that is shown again would play it on every visit |
| the map is sized by `size-full` and not by its edges | the stylesheet of maplibre is in no layer, so its `position: relative` beats every class of ours, and the map would have no height |
| the first map is made at full size and out of sight | it is ready before its page is opened, and then has the right size |

## Rules

### 1. One screen, one job

**Do:** Give a screen one filled button and at most five blocks, and put more one level down.
**Why:** The owner wants one thing at a time, and a second filled button says that both are the thing to do.

### 2. No paragraphs

**Do:** Write a label of 1 to 3 words and a second line only when it changes what someone does, and put anything longer behind `Info` or into the wiki; without praise, blame or an example number, in French written as French.
**Why:** The owner threw out a whole version because each block explained itself.

### 3. A missing value is never a dash

**Do:** Show 0 where nothing happened yet, an estimate with "~" where there is one, and leave the number out where 0 would be untrue; an empty field shows what counts without it.
**Why:** A dash says neither "nothing" nor "not known", and the owner found it on half the screens.

### 4. The first card of Today never jumps

**Do:** Keep the first card of Today equally high on every day and while it waits, with no button, line or note that only some days have; what is news goes into the status line above the days.
**Why:** The line of days stands right under it and jumps while a finger swipes from today to yesterday, which the owner had put right several times.

### 5. Every action can be taken back

**Do:** Act at once and offer Undo in the toast, which names the thing and what happened to it ("Oats", "Added to Lunch"), and show none where the screen shows it already; ask first only for what cannot be undone.
**Why:** Logging happens many times a day, and a question on each one costs more than the rare mistake.

### 6. One home for each thing

**Do:** Give a function one place; only a swipe with the button that does the same, the round button with the plus of a meal, and the way out of a dead end stand twice.
**Why:** The owner found 33 functions that opened from several places under other names, and could not tell which one was meant for what.

### 7. A sheet does not ask what the screen under it says

**Do:** Show the meal and the day once, at the top of Add, and let the button of the sheet name them ("Add to Lunch"); a sheet asks for them only when nothing under it says where the food goes.
**Why:** The same two pills stood in seven sheets, each time somewhere else, and food went to the wrong meal.

### 8. Who waits sees what for

**Do:** Show `UiMovingMark` in place of what comes, with one line under it: a word and, in bold, the name of the file or how many of how many are done; and let a card that only reads its data be all grey, its title too. The logo is for work that takes long, grey for what comes in a moment.
**Why:** The logo alone in an empty sheet did not say whether a file was read or something was being saved, and the owner took real titles beside grey blocks for a fault.

### 9. Nothing is told by colour alone

**Do:** Put a word, a number or a shape beside every colour that means something, give a button without a word its name, and make every touch target 44 px or more, with `before:-inset-4` where the control itself is smaller.
**Why:** Some people see the three colours of food as one, and some hear the screen.

### 10. The shape says what a thing is

**Do:** Make what does something round (a button, a chip) and give what holds a value soft corners (a field, a date, the chosen one of several), in one of the three heights `--spacing-control-l`, `--spacing-control-m` and `--spacing-control-s`; what lies inside something else has its corner less the padding between.
**Why:** Whoever cannot tell two colours apart still sees which is which, and other heights or corners that do not run beside each other look like a mistake.

### 11. Large text moves things and cuts nothing

**Do:** Let a button or a value go below its name when both do not fit, let text wrap, and never break a number.
**Why:** People read this app with text at 200 %, and French words are longer.

### 12. A card with nothing to say is not there

**Do:** Leave out a card without data, and give an empty page a title and a button, with no example numbers and no drawn stand-in for a chart.
**Why:** A made-up number in a diary can be taken for a real one.
