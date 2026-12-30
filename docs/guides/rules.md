# Rules, words and numbers

## What this is

**Source:** `src/domain/`, `src/config/`, `src/rules/`

What the app knows, without a database, a screen or a phone: `src/domain/` holds the words, `src/config/` the numbers and
`src/rules/` the calculations. The reasons of the numbers of the energy model stand in `docs/guides/energy.md`, those of
the ways somebody goes in `docs/guides/ways.md`.

## What goes where

**Source:** `src/domain/body.ts`, `src/config/body.ts`, `src/rules/body/readingsToKeep.ts`

| Folder | Holds | Never holds |
| --- | --- | --- |
| `src/domain/` | closed lists, the schema and type of a thing several layers speak of, small functions on one of them | a number somebody could want to change |
| `src/config/` | limits, defaults and the settings of a person, a file for each subject | a calculation |
| `src/rules/<area>/` | calculations of one area, a file for each, a folder for a topic with several | a contract, a row of the database, a text, anything of a page |

## What the checks hold

**Source:** `tests/plugins/conventions/rules.ts`

| Check | What it refuses |
| --- | --- |
| `tests/plugins/conventions/rules.ts` | a rule that reads the clock, chance, the network or storage, a shape of `src/domain/` written both as a type and as a schema |
| `tests/plugins/conventions/untested.ts` | a calculation no test and no endpoint reaches |
| `tests/plugins/conventions/numbers.ts` | a number of `src/config/energy/`, `src/config/activity.ts`, `src/config/height.ts` or `src/config/smooth.ts` that its guide does not explain |

## Rules

### 1. A rule is given everything

**Do:** Pass in the day, the person's facts and the numbers, and return a value; ask for nothing and change nothing.
**Why:** The engine, a screen and a test call the same function, and only the one that has the facts knows where they are from.

### 2. A rule speaks its own words

**Do:** Take and give types of `src/domain/` or of the rule itself, and let the service turn the answer into the contract.
**Why:** A rule that imported the type of a contract changed whenever a screen wanted another field.

### 3. One shape is written once

**Do:** Write the schema of a thing in `src/domain/` and infer its type from it, then use both in contracts, rules and settings.
**Why:** A type beside a schema agrees with it on the day it is written.

### 4. A limit or a default is a number of the config

**Do:** Put a number that somebody could want to change, or that two files read, into the file of its subject in `src/config/`; a number that only makes sense inside one calculation stays in its file under a name.
**Why:** The limits 20 and 400 were written twice, and nobody could tell which one counts.

### 5. A setting is one entry of a table

**Do:** Add it to the file of its subject in `src/config/settings/` with its default and its limits, and read it from `user.settings`, which always has every one.
**Why:** With the default repeated in each screen, changing it in one of them would show one time and remind at another; and only what a person changed is stored, so a better default reaches everybody else.

### 6. The order of a sum stays

**Do:** Keep the order of additions when a calculation moves, and compare old and new with random input.
**Why:** Two sums of the same numbers in another order differed in the last digit of an answer.

### 7. Not known is not zero

**Do:** Give `null` for what cannot be said, and let who shows it decide what stands there.
**Why:** A zero goes into the next average as if somebody had measured it.
