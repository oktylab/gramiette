# Database

## What this is

**Source:** `src/models/bodyReadings.ts`, `src/repositories/body/ReadingRepository.ts`

Postgres inside the app: `src/models/` holds the tables, `src/repositories/` the questions to them. Copy
`src/models/bodyReadings.ts` and `src/repositories/body/ReadingRepository.ts`.

## The tables

**Source:** `src/models/`

| Table | Holds |
| --- | --- |
| `profiles` | who the person is: the facts the formulas need, units, language, settings, the last searches |
| `goals` | a row for each phase; the open one has no `ended_on` |
| `plan_days` | what was decided on a day: the daily numbers that count from it and where they came from, what a check-in said and what the person took, or both |
| `days` | what is true of a whole day: how completely it was logged, what moves the scale, a note. No row: nothing was said |
| `diary_entries` | what was eaten, each with a copy of the record as it was |
| `body_readings` | the weight and what was measured with a tape: one of a kind on a day |
| `foods`, `recipes` | what can be logged. The foods of a recipe are a list in the row, each with its copy. `split` on a recipe: it is logged food by food |
| `kept_foods` | what the person keeps about a food: a star, and portions of their own. No row: neither |
| `food_tables` | which version of each national table is among the foods |
| `photos` | the person's own pictures of foods. A food, or the copy of a quick entry, names one as `photo:<id>`; one that nothing names goes at a later start |

- A row of a person has their `user_id` and goes with their profile.
- Nutrients are a map from the codes of `src/domain/nutrients.ts` to amounts in the unit written there.
- The copy in an entry stays as it is when the food changes later, so the past is never written anew.

## What the checks hold

**Source:** `tests/plugins/conventions/models.ts`, `tests/plugins/conventions/repositories.ts`

| Check | What it refuses |
| --- | --- |
| `tests/plugins/conventions/models.ts` | a table without a file of its name, two tables in one file, a type of a row written by hand |
| `tests/plugins/conventions/repositories.ts` | a file without exactly one class of its name ending in `Repository` or `Memory`, anything beside it but imports, a repository that takes something from another |
| `tests/plugins/conventions/migrations.ts` | a migration that is changed, missing or out of order |

## Rules

### 1. One table, one file, two types

**Do:** Give a table the file of its name with the type of a row that is read and of one that is written (`BodyReading`, `NewBodyReading`), and take ids, days and stamps from `src/models/columns.ts`.
**Why:** Whoever needs the row finds its columns, limits and types in one place.

### 2. A fact is a column, a preference is a setting

**Do:** Give anything a chart or a formula could want the history of a column or a table of its own, and put only choices about the app into `settings`.
**Why:** A setting has no past, so a target or a body weight kept there would rewrite last month every time it changes.

### 3. The database changes by migration only

**Do:** Edit the model, run `npm run db:generate`, and read the SQL it writes; never edit a migration that a phone may already have run.
**Why:** The only copy of somebody's diary is on their phone, and nobody can repair it from here.

### 4. The table refuses what may not be

**Do:** Write a closed list and a range as a check of the table too, beside the check of the contract.
**Why:** A backup and an import write rows no contract has seen.

### 5. A repository only asks

**Do:** Let a method build one question, send it and give back rows; it decides nothing, calls no other class, and knows no contract.
**Why:** A decision hidden in a query is met by whoever trusted the name of the method.

### 6. One row is asked for by what is expected

**Do:** Take `this.one(…)` when there may be none, which gives `null`, and `this.written(…)` after a write that always gives one.
**Why:** `rows[0]` was quieted with a cast, which hides the case without a row.

### 7. Every question names the person

**Do:** Start the condition with `rowsOf`, `daysOf` or `rowOf` of `src/models/conditions.ts`, which take the person's id.
**Why:** A question that forgets it reads or deletes whatever stands in the table, and nothing on a phone with one profile shows it.
