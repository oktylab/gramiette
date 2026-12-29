# Without supplements

**Written:** 2026-12-29. **Status:** done on the same day. **Baseline:** 2eef0e8.

## Goal

Portion is about food and the body. Supplements were a second app inside it: products, labels, doses, schedules, limits
and a search of their own, with thin data. They go completely, and what only existed because of them goes too.

## Decisions

| What | Decision | Why |
| --- | --- | --- |
| Tables | The three of supplements go. What was logged in them goes with them | Nothing would read them |
| Days, history, averages | One total: the food. No more food, supplements and both | Every sum was kept three times |
| Upper limits | Only limits that food can reach stay | A limit for pills says nothing about a plate |
| Rings, calendar, reminders, scanner, CSV | Lose their part for supplements | |
| Creatine | The app no longer knows that somebody takes it, so its water is not explained. The article says so | It was read from the doses |
| Drinks page | Shows drinks, caffeine and alcohol, and is called that | |
| Files of before | Are read, their supplements are passed over | People keep them |
| Wiki | The articles stay as reading, without steps in the app | They have sources and cost nothing |

## Tasks

Each ends with the checks and the tests it touches passing.

1. **The old data.** Prove that a phone of 1.0.0 with supplements in every place (plan, doses, settings, layout) opens, and
   loses nothing else.
2. **One total.** Learn which numbers change when only food counts, and prove that days without supplements keep theirs.
3. **Limits.** Learn which limits food can reach with the data there is, and drop the rest with their explanations.
4. **Screens.** No link, setting, card, search hit or text leads to supplements. Look at each screen that had one.
5. **What is left over.** Find what now has one user, one case or one value, and fold it in.
6. **All of it at once.** Every check, every test, the build, a 1.0.0 phone and both kinds of files in the built app. Then
   the guides, the store text, the changelog, and this plan to the archive.

## Not part of this

A release, and removing any other feature: that is asked first.
