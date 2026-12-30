# Styles

## What this is

**Source:** `src/app/globals.css`, `src/app/styles/`

Tailwind for a word or a gap in a component, and a class in a css file for whatever has a name. What the look is meant to
say stands in `docs/guides/components.md`; here stands how the files are written and why some lines look odd.

| File | Holds |
| --- | --- |
| `src/app/globals.css` | sizes, times, the head and the columns of a page, a press, less motion |
| `src/app/styles/colours.css` | every colour, by what it is for |
| `src/app/styles/surfaces.css` | titled groups, rows, rows that swipe |
| `src/app/styles/controls.css` | what is tapped, written in or slid |
| `src/app/styles/overlays.css` | sheets, menus, the keys for sums, the message |
| `src/app/styles/bar.css`, `src/app/styles/pageTurn.css`, `src/app/styles/motion.css`, `src/app/styles/wait.css`, `src/app/styles/plate.css` | the bar, pages that slide, the logo that moves, grey shapes, the ring of a day |
| `src/features/today/today.css` and one for each other feature | what only that screen has |

## Names that carry a meaning

**Source:** `src/app/globals.css`, `src/app/styles/`

| Name | Is |
| --- | --- |
| `--size-l`, `--size-m`, `--size-s` | the three heights: the one thing to do, what fills a line, what stands beside other things |
| `--reach` | how far the touch of a small control goes beyond it, so that it is as tall to the finger as a large one |
| `--bleed` | how far a row goes to reach both edges of the screen |
| `--bar-space`, `--rail-space` | what the bar covers at the bottom, and at the side on a wide screen |
| `--kb`, `--keys` | how high the keyboard and the keys for sums stand; nothing while they are away |
| `--above` | what the message with Undo stands on: the bar, a button, or the keyboard |
| `--v`, `--at` | how much of a target there is, and where the target was once there is more |
| `--cell` | how wide one day of the week line is |

## Lines that look odd

**Source:** `src/app/globals.css`, `src/app/styles/`, `src/features/activity/activity.css`

| Where | Why it is so |
| --- | --- |
| `--sat` takes the larger of two values | some Android web views draw under the status bar and still say that `env()` is 0 |
| a sheet is a hair see-through | what is solid to Chromium counts as solid in its round corners too, and those stay undrawn |
| the pane behind a swiped row is one pixel smaller | a row 58.4 px high shows its pane as a line |
| the rules for less motion stand twice | a media query and a class cannot share one; `tests/page/app/look/LessMotion.test.ts` compares both |
| the text of a number field stands there a second time, unseen | the field cuts what stands out of it, and the last figure of a large, tight number does; the copy gives the width |
| the grey shapes have no soft start | whoever is quick would see an empty page |
| the first map is made at full size and out of sight | it is ready before its page is opened, and then has the right size |
| the line of days starts at a fixed place while it waits | a drawn shape cannot be rolled to the day that is shown |

## What the checks hold

**Source:** `tests/app/designTokens.test.ts`, `tests/plugins/conventions/styles.ts`

| Check | What it refuses |
| --- | --- |
| `tests/plugins/conventions/styles.ts` | a comment in a css file, a class or a variable nobody uses, a colour outside of `src/app/styles/colours.css` other than black and white |
| `tests/app/designTokens.test.ts` | two colours too close to read, a press that looks like something else |

## Rules

### 1. The shape says what a thing is

**Do:** Make what does something round (a button, a chip), and give what holds a value soft corners (a field, a date, the chosen one of several).
**Why:** Whoever cannot tell two colours apart still sees which is which.

### 2. One of three heights

**Do:** Take `--size-l`, `--size-m` or `--size-s` for every control, and `--reach` for the touch of a small one.
**Why:** Controls of other heights beside each other look like a mistake, and a small one is missed by the thumb.

### 3. Inner corners follow the outer ones

**Do:** Give what lies in something else the corner of that less its padding.
**Why:** Two corners of one size, one inside of the other, do not run beside each other.

### 4. A colour is asked for by its purpose

**Do:** Write `var(--acc)`, `var(--label-2)` or `var(--surface)`, and add a missing purpose to `src/app/styles/colours.css`.
**Why:** Each theme and each colour somebody picks changes all of them at once.

### 5. The three colours of food change together

**Do:** Check `--protein`, `--carbs` and `--fat` side by side for colour-blind eyes before changing one.
**Why:** They were made equally bright, and one that is changed alone looks like its neighbour to some.

### 6. Large text moves things, and cuts nothing

**Do:** Let a button or a value go below its name when both do not fit, and try 320 px with text at 200 %.
**Why:** A long French word beside a switch is where a row breaks first.
