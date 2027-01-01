# 0030. A recipe is a food with ingredients

**Date:** 2026-12-31
**Status:** Accepted

## Decision

A recipe is a row of `foods` that a person made, with the source `recipe`. One column more, `recipe`, holds its
portions, cooked weight, notes and ingredients, and is empty for every other food. Its nutrients stand where those of
every food stand. `recipeRow` works them out and gives them together with the ingredients, so neither is saved without
the other.

- An ingredient names a food or another recipe by its id and keeps a copy of it, so one that is gone costs nothing. When
  a recipe is saved, those that contain it are worked out again.
- An entry of the diary and an ingredient name one thing, a food. Search, stars, what was eaten last and own portions
  take a recipe like any food.
- A recipe is deleted like an own food: it is hidden, can be brought back, and an old day still knows it.
- An import works the nutrients out again, whatever the file says.

## Why

A recipe was a table, a list, a search in the browser and a shape of its own beside those of foods, and 20 places asked
which of the two they had. None does now. A few places still ask whether a food has ingredients, each for something
a person sees: its own page, food by food into the diary, "3 foods" instead of an amount. The app has 390 lines and
four endpoints fewer.

Weighed and refused:

- Nutrients worked out when a recipe is read, as before: the database searches, filters and sorts by them.
- A row of its own beside the food for what only a recipe has: a second write and a join in every list, for five fields.
- A table of ingredients: the copy of each food has to be kept anyway, and nobody asks for an ingredient alone.

The price is that a better formula reaches recipes only through a migration. With 200 recipes a search takes 10 ms
instead of 6 and saving one 30 instead of 19, because each comes with its ingredients. A portion of exactly 481.5 kcal
is shown as 481 and no longer as 482, as the diary always did.
