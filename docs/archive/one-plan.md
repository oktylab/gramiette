# One plan, and nothing hidden

**Written:** 2026-12-29. **Status:** done on the same day. **Baseline:** 4751e84.

## Goal

Somebody new sees what Progress will show them before there is anything to show. A person's goal, daily numbers and
check-in are one page. Whoever wants to know why a number is what it is reads the whole sum, and changes the few choices
in it that are a matter of opinion. The diary is kept in 11 tables instead of 14.

## Decisions

| Question | Decision | Why |
| --- | --- | --- |
| Cards without data | Always there, empty, with one line that says what fills them | A card that hides looks like a feature that does not exist |
| Empty charts | No example numbers | A made-up number in a diary can be taken for a real one |
| Arranging Progress | Goes; Today keeps it | The order carries a meaning there, and nobody has to hide what is always useful |
| What a person sets | Always wins over what the app works out | The app proposes, and never blocks |
| Speed towards a goal | Typed as a weight a week, a day to arrive or an energy; kept in one way | One truth, three ways to say it |
| Different days | An amount for each weekday, behind one switch | It says what training days, rest days and swaps said together |
| Shares per meal, eating styles | Go | Neither changes what a day adds up to |
| Choices in the sum that stay | Formula at rest, protein per kg, of lean or whole weight, fat per kg, days between check-ins; also a burn measured in a lab | Studies leave room for them |
| The other seven | Fixed at their defaults of today | Levels at which a word is said, and switches of the estimate itself |
| Numbers and formulas | None changes. What is the app's own estimate is called that | The research stands |
| Reminders | Meals, weight, water | The others repeat what Today and Progress show |
| Tables | The notes of the food import shrink to the version of each food table; numbers of packs stand in the food; favourites and own servings are one; targets and check-ins are one | Each pair is one thing to a person, or nothing at all |

## Tasks

Each ends with every check, every test, a 1.0.0 phone opened by the built app, a look at the screens, and a commit.

1. **Progress is whole from the first day.** Learn what each card and each page behind it shows with nothing, with one
   day, and with a week. None may vanish.
2. **Eleven tables.** Learn who asks each table, how fast a scan finds a pack among all foods, and what a file of 1.0.0
   holds of them. Prove that favourites, servings, targets and check-ins are the same after the move.
3. **One plan.** Read the research on energy and macros first. Prove that the numbers proposed to somebody who changed
   nothing are the same as before, that a typed number stays through a check-in, and that saved training days keep the
   energy of each weekday.
4. **The sum, for whoever wants it.** Every step with its formula, its article and its studies, and the choices beside
   the number they change.
5. **Three reminders.** Prove that a phone with the others set gets none of them after the update.
6. **Cards that belong together.** Look at every card of Progress empty, with a day and with a month. Each has one main
   number, at most one short line under it, and the same places for the same things. Nothing is said on two cards, and
   nothing logged is never shown as zero.
   Seen on the first look, to be gone at the end:
   - Energy says 0 kcal when nothing was logged, and stacks four lines under what is burned.
   - An empty chart is a grid without a scale that stops before the edge of its card.
   - Weight says one weigh-in three times, and draws its doubt as a grey block.
   - An average day of nothing has 0 g of everything.
   - Two switches for the period on one page, and one that changes nothing while there is no data.
   - "A few facts missing" does not say which.
7. **One range, and an honest projection.**
   - One range for the whole page, in words: the last days, this goal, everything, or dates of one's own. Only ranges that
     would show something else are offered, and none while there is nothing to show.
   - "This goal" runs from the day the goal began to the day it is reached.
   - The projection has two lines: where the plan leads, and where the food of now leads. Each says its day. A target that
     was kept is not drawn as if the new one had been taken.
   - Drinks and single nutrients use the same range.
8. **Nothing to sort, nothing twice.** Look at every menu of the app. The ones that only sort, filter or switch parts of
   a chart go, and one entry is a button. Recipes and foods stand under their names in the library, and making either is
   one tap.
9. **One way to type.** One field for numbers and one for words. The unit is always in the field, an empty one always
   says so in the same way, and a sum, a comma and a tap work the same everywhere.

## Not part of this

A second profile, a release, new formulas, and new features.
