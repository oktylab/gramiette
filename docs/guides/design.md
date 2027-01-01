# Design

## The look

**Source:** `src/frontend/styles/`

Quiet, ink on paper with one colour, one thing at a time. If a screen needs explaining, it is not finished.

- **Ink:** `--color-label` for text, `--color-label-2` for a second voice, `--color-label-3` for chevrons and "~". No coloured icons or tiles, no gradients, no pills or dots as decoration; only a flag, the picture of a food and the map have colours of their own.
- **The one colour** is picked by the person, the yellow of the icon until then. `--color-accent` fills the one thing to do, a switch and what is chosen; a line or a dot is `--color-accent-line` and a word `--color-accent-text`, because yellow is too light for those on a white page and is ink there. What only shows how far something is, as the rings of a download, is ink.
- **Food:** `--color-protein`, `--color-carbs` and `--color-fat`, always in that order with their word beside them. They were made equally bright, so check all three side by side for colour-blind eyes before changing one. A second line of a chart is grey or dashed, never a new colour.
- **Logs:** `--color-packed`, a blue, marks on the timeline of the logs what is compressed. It stands there without a word, as an export and a deletion treat both alike (decision 0034).
- **Red** only for deleting, a failure and an allergen the person listed. Over a target is no mistake: the part is full, with a gap where the target was, and the number stays ink.
- **Type:** Hanken Grotesk with tabular figures, 16 px for everything, 14 for second lines and nothing smaller, 20 and 30 for titles, 24 to 52 for the one number that matters, 76 for that of a running activity, which is read at arm's length. No capitals for emphasis.
- **Motion:** what a finger moved goes on as a spring with the speed of the finger and can be caught again; what a tap started leaves the way it came, faster. Only `transform` and `opacity` move, nothing loops but the tray of the welcome screen, which stays in balance while somebody looks at it and rests after 75 seconds in which nobody touched or tipped it, input is never blocked, and less motion turns movement into a short fade.
- **Emoji** stand for what a person eats, drinks, does or is, and each has a film. It plays once, for what was just chosen, opened or logged; the rows of a list stand still. Never two at a time, but for the foods on the tray of the welcome screen, never for what was refused, and not with less motion (`docs/decisions/0032-what-is-chosen-moves.md`).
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
| add something else than a food | Quick entry, Drink and Weight in one line over the foods, each with a sheet of its own that has the arrow back |
| make a food or a recipe | a row for each over the list of one's own, which opens its form at once: no menu, and no question before it |
| find a food | three lists that never mix: Foods, Products, Mine; typing is enough, and each row has the sign of its source |
| sort or filter | nothing: one good order, and a search over a long list |
| choose | up to 4: all of them side by side; more: a row that opens them; with an emoji each: all of them at once, a tap marks one and plays its film |
| go on after a choice | the button under it, which cannot be tapped before something is chosen; never the choice itself |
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

**Do:** Give a screen one filled button and at most five blocks, and put more one level down. Where two things are needed before one can begin, as the permissions for location and steps, they are two round buttons of one look over the map, and each has a tick once it is given.
**Why:** The owner wants one thing at a time, and a second filled button says that both are the thing to do.

### 2. No paragraphs

**Do:** Write a label of 1 to 3 words and a second line only when it changes what someone does, and put anything longer behind `Info` or into the wiki; without praise, blame or an example number, in French written as French.
**Why:** The owner threw out a whole version because each block explained itself.

### 3. A missing value is never a dash

**Do:** Show 0 where nothing happened yet, an estimate with "~" where there is one, and leave the number out where 0 would be untrue; an empty field shows what counts without it.
**Why:** A dash says neither "nothing" nor "not known", and the owner found it on half the screens.

### 4. The first card of Today never jumps

**Do:** Keep the first card of Today equally high on every day and while it waits, with no button, line or note that only some days have. Nothing comes in above it later: what has to be asked for first, as that a check-in is due, is not said on Today at all, and the days under it are grey for as long as it is.
**Why:** The line of days stands right under it and jumps while a finger swipes from today to yesterday, which the owner had put right several times.

### 5. Every action can be taken back

**Do:** Act at once and offer Undo in the toast, which names the thing and what happened to it ("Oats", "Added to Lunch"), and show none where the screen shows it already; ask first only for what cannot be undone.
**Why:** Logging happens many times a day, and a question on each one costs more than the rare mistake.

### 6. One home for each thing

**Do:** Give a function one place; only a swipe with the button that does the same, the round button with the plus of a meal, the export of one activity on its own page, which the owner asked for, and the way out of a dead end stand twice.
**Why:** The owner found 33 functions that opened from several places under other names, and could not tell which one was meant for what.

### 7. A sheet does not ask what the screen under it says

**Do:** Show the meal and the day once, at the top of Add, and let the button of the sheet name them ("Add to Lunch"); a sheet asks for them only when nothing under it says where the food goes.
**Why:** The same two pills stood in seven sheets, each time somewhere else, and food went to the wrong meal.

### 8. Who waits sees what for

**Do:** Show `UiMovingMark` in place of what comes, with one line under it: a word and, in bold, the name of the file or how many of how many are done; and let a card that only reads its data be all grey, its title too. The logo is for work that takes long, grey for what comes in a moment. A file that is read, brought in or restored has a sheet with the logo from the moment it is chosen, for a second at least, so that nobody sees only the word that it is over.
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

### 13. One list, one kind of picture

**Do:** Give the things of a list an emoji or a photo, and put what does something, a scan, a quick entry or a new food, apart from them, as a button or as rows of their own over the list, with an icon in ink. What is no food and no drink has a line icon too. The streets, the houses and the hills of a map are shown by small drawings of real towns and lands kept in the app: streets flat from above, houses with their true outlines, hills as lines from measured heights.
**Why:** A line icon among the emoji looked like a picture that was missing, and the owner took "Scan" between the drinks for one of them. Emoji of a motorway and a mountain in the sheet that downloads a map looked out of place to them, and houses invented by code were "just like boxes everywhere" and like no real city.

### 14. A sheet is there again when somebody comes back

**Do:** Let a sheet stay behind the page that is opened from it, and show it as it was on the way back, with what was typed and chosen; close it only when its work is done or somebody goes elsewhere. Open the camera of the phone over what is there, and a page only once there is something to show on it.
**Why:** The owner opened the camera from the drinks and closed it: a page nobody had asked for flashed up, and the drinks were gone.

### 15. A sheet is as high as what it holds

**Do:** Let a sheet end under its last button; keep the whole height for a list that is searched. The sheet over the map of Activity goes up to its last row, or until only `ACTIVITY_PANEL.leastPicturePx` of the map are left, and has no place to go up to when the middle shows everything. When something else comes into it, it is measured first and then goes to its new height once, up or down from where its edge is. A form has a sheet of its own, which lies over the bar of the app and ends in its own button.
**Why:** When one sheet held foods, drinks and the weight in turn, half of it was empty under the weight, and under the drinks the bar of the app covered the sizes.

### 16. Buttons are few, and the list begins early

**Do:** Let one thing in a sheet look like a field or a button, and write what chooses between lists or kinds as plain words; put what is used now and then inside what it belongs to, as the scan in the search.
**Why:** Add had eight grey pills of one weight over its list, and the owner found that everything was a button and nothing clear.
