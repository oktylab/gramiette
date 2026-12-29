# Fewer tables, one library

**Written:** 2026-12-29. **Status:** done on the same day. **Baseline:** 0b13344.

## Goal

The app keeps 22 tables for what a person sees as six things, and the library asks which of three drawers something lies
in. Afterwards there are 17 tables, a recipe is one thing however it is logged, and the library is one list.

Every row keeps who it belongs to: several profiles on one phone may come later.

## Decisions

| What | Decision | Why |
| --- | --- | --- |
| Recipes, their ingredients, saved meals | One table. The foods are a list in the recipe; a switch says whether it is logged as one line or food by food | They differ in that one thing only |
| Supplements and the lines of their label | One table, the lines are a list in it | A line is never asked for without its product |
| The plan of a supplement | Stays a table | A product can be shared, a schedule belongs to one person |
| Weight and measurements | One table of readings, the weight is one kind | The same day, source and rules twice |
| Last searches | A list with the person | Ten words nobody ever joins with anything |
| The copy of a food in each entry of the diary | Stays | The past must not change when a food does |
| Library | One list of own foods and recipes. No drawers, no three dots on each row: what can be done stands where the thing is opened | One question less on each visit |
| Categories in the library | Go | The search filter of Add has the same shelves |
| Supplements | A page of their own, under You with the rest of the plan, and behind the title of their card on Today | They have doses and times, foods have not |
| Recipe form | Name, foods, portions. The rest is folded away | Most recipes need nothing else |
| Files of version 1 | Are read for good and turned into the new shape. New files say version 2 | People keep them |

## Tasks

Each ends with the checks and the tests it touches passing.

1. **Old data first.** Before any table changes, have a database as 1.0.0 writes it, with every kind of row and the odd
   ones: a recipe in a recipe, a food that is gone, a saved meal that was logged, an empty note. Prove it opens today.
2. **Recipes are one table.** Learn what deleting, undoing, unpacking, the photos and the cleaning of foods need to know
   about the foods in a recipe. Prove that numbers, order and links to the diary are the same after the move.
3. **Labels, readings and searches follow.** Prove that a typed weight still wins over the scale, and that limits hold
   for each kind.
4. **Files of both versions are read.** Prove it with a file of version 1 that has everything, and with one that is wrong.
5. **One way to log and to undo a recipe.** Prove that deleting one and taking it back leaves diary and other recipes as
   they were.
6. **The library is one list, supplements have a page.** Learn every address that leads to the old places, reminders and
   shortcuts too; none may end nowhere.
7. **Look at it.** Small and large phone, tablet, both languages and themes, text at 200 %, empty and full.
8. **All of it at once.** Every check, every test, the build, and a 1.0.0 database opened by the built app. Then the
   guides, the changelog, and this plan to the archive.

## Not part of this

A second profile, a release, other tables, and the numbers behind the targets.
