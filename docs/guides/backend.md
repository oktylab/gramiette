# Back end

## What a row means

**Source:** `src/backend/database/tables/`

- `records`: what somebody said about a day, at most one row for each kind and day. Without a row of the kind `day`, nothing was said about it; a `scaleSkip` names the readings a scale must not bring back, because they were deleted.
- A weight, targets and a goal count until the next row of their kind. No row says so: whoever asks takes the row of the day or the last one before it, and a goal ends where the next begins.
- `activities`: `data` is what a list and the energy need, `detail` what was worked out of a way and what its person corrected, which only an opened one reads; a way from a file or from before `recordings` has its places there too. A finished one has the first, one that went over the ground both.
- `recordings`: what the phone said on a way, one packed list for each source of an activity. The list of a deleted activity goes at a later start, so that Undo brings all of it back.
- `kept_foods` without a row: neither a star nor portions of one's own.
- A recipe is a food of the person's own that also has ingredients. `split` on it: it is logged food by food, as a saved meal.
- `photos`: a food, or the copy of a quick entry, names one as `photo:<id>`; one that nothing names goes at a later start.
- Nutrients are a map from the codes of `src/shared/schemas/nutrients/nutrientMap.ts` to amounts in the unit written there.

## Rules

### 1. Every refusal is named

**Do:** Throw `AppError` with a code of `src/shared/enums/errors.ts`, list the codes an endpoint can answer in its `errors`, and add a code only when a screen treats it differently.
**Why:** A screen compares the code and never the English sentence behind it, and a code that is not in the contract fails the test that meets it.

### 2. Say which day is meant

**Do:** Take `Today` only where the phone means today and `CalendarDay` where a screen may ask for any day; read the day of a stored moment with `dayOf` and the person's `dayStartHour`, never from `toISOString()`.
**Why:** `Today` stood in the schema for any day of the diary, and a day long past became today without a word; around midnight `toISOString()` gives the day of UTC and not the person's.

### 3. The order of fields is part of a schema

**Do:** Spread shared fields where they stood (`...Origin.shape`) instead of putting them in front with `extend`.
**Why:** Wrong input is reported in the order of the fields, and a screen shows the first.

### 4. A row never leaves its service

**Do:** Turn a row into the shape of the schema in a private method named after what it makes, `toReading(row)`, that picks each field.
**Why:** A column added for the database would otherwise reach a screen, and the export of the diary with it.

### 5. More than one write is one transaction

**Do:** Wrap them in `this.transaction(async (tx) => ...)`, ask everything in there of `tx`, and never wait for the network inside.
**Why:** A phone is switched off at any moment, and half a day copied is worse than none; the phone has one connection to its database, so every other question waits for the transaction.

### 6. Without network, everything but a lookup works

**Do:** Let only a lookup the person asked for reach a client, and answer the rest from the phone.
**Why:** The app is used in shops and kitchens with one bar of signal, and a diary that waits is not filled in.

### 7. A fact is a column, a preference is a setting

**Do:** Give anything a chart or a formula could want the history of a column or a table of its own, and put only choices about the app into `settings`.
**Why:** A setting has no past, so a target or a body weight kept there would rewrite last month every time it changes.

### 8. What is read and written together is one row

**Do:** Keep the foods of a recipe or the places of an activity as a list in their row, and two kinds of one thing in one table with its kind in the data; make a column of what a question filters, sorts or must find only once, and data of the rest; give a thing its own table only when it is asked for alone, belongs to somebody else than its parent or has to outlive it.
**Why:** The app had 22 tables for six things, each seen again as a drawer in the library, and opening a walk took 17 ms with a row for each place against 1 ms with one value; whole days as one document were tried too, but totals over months and limits for each value need rows. A new kind then needs no migration, and a number column beside the data made no question faster.

### 9. The past is not written anew

**Do:** Give each entry of the diary its own copy of the food as it was, and store no number that follows from others, as the energy of an activity, which is worked out from the way and the weight of that day. The one exception is a recipe, whose nutrients `recipeRow` writes together with its ingredients, because the database can search, sort and offer it like any food only when it has the numbers of one; a better formula therefore needs a migration that works its recipes out again.
**Why:** A food that changes later must not change what was eaten, while a better formula should correct the past too.

### 10. The table refuses what may not be

**Do:** Give a column with a closed list a check with `oneOf` and one with a range `between`, both read from the `enums` or the `config` the schema reads, and leave to the database whatever concerns several rows or columns. Give data in JSONB its shape with `typed`, which checks it each time it is written or read; take `checkedOnWrite` only for a column a year of the diary is read from at once, or one whose reader repairs what is old, as the settings. Let the shape refuse what is impossible and the schema of the endpoint what is unbelievable, use no `transform`, `default` or `catch` in it, and make it wider only, or write a migration.
**Why:** An import and a restored backup of before write rows no schema has seen. A shape as strict as the endpoint would refuse a ride of 1,100 km at its end, and one made stricter later would stop every screen that lists an old row. Checking the nutrients of 5,000 entries on every reading made the history of a year a third slower.

### 11. Every question names the person

**Do:** Start the condition of a query with one of the methods of `src/backend/core/Repository.ts` that take the person's id, those for the foods included.
**Why:** A query that forgets it reads or deletes whatever stands in the table, and nothing on a phone with one profile shows it.

### 12. The database changes by migration only

**Do:** Edit the table, run `npm run migration` and read the SQL it writes; never edit a migration that a phone may already have run.
**Why:** The only copy of somebody's diary is on their phone, and nobody can repair it from here.

### 13. An answer means it is on disk

**Do:** Let the database files of `src/backend/database/phone/` write every changed file, and the list of which file is which (kept twice), before an answer leaves the worker; keep spare files open, and hold what a statement needs beyond them in memory until they are real files, still before its answer.
**Why:** An app is killed at any moment, and one that died while the list was written would start empty; Postgres opens files in the middle of a statement, where a browser can create none, which is why this store is ours and not the one of PGlite.

### 14. The old database stays until the new one is whole

**Do:** Unpack a first start and a restore into a folder of their own, and delete the one before only when the new one opened.
**Why:** The database is the only copy of somebody's diary.

### 15. An address says whose it is and what happens

**Do:** Begin an address with the name of its contract, then put at most the key of one thing and one word: a noun that GET asks for or a verb that POST does. Without a word the method names the endpoint, as below. Put what names the thing into the path, and what chooses among its answers, or says which day it is for the phone, into the query. Answer with `{ item }` for a thing, `{ items }` for a list, `Done` when there is nothing to say, and a schema of its own for what was worked out. Taking back a removal is `restore`: with what was removed, or by its id when the row is still there. Take the address from the contract everywhere else.
**Why:** Five contracts answered under `/foods` and seven under `/me` and `/analytics`, `save` was POST here and PUT there, and a food came back as `food`, `item` or itself, so each call was looked up; nobody outside asks these addresses, so one that is wrong is changed and not kept beside the new one.

```text
list: GET /api/v1/foods
add: POST /api/v1/foods
get: GET /api/v1/foods/[id]
save: PUT /api/v1/foods/[id], the whole of it
change: PATCH /api/v1/days/[date], only the fields that are sent
remove: DELETE /api/v1/foods/[id]
categories: GET /api/v1/foods/categories
restore: POST /api/v1/foods/[id]/restore
```
