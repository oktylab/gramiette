# Endpoints

## What this is

**Source:** `src/contracts/readings.ts`, `src/entrypoints/api/routes/readings.ts`

An endpoint is a contract in `src/contracts/` and one line in `src/entrypoints/api/routes/`. A screen and the engine read
the same contract, so neither can say something the other does not know.

## Writing one

**Source:** `src/core/endpoint.ts`, `src/entrypoints/api/routeGroup.ts`

Copy `src/contracts/readings.ts` and `src/entrypoints/api/routes/readings.ts`.

1. Write the contract: what is asked, what is answered, each refusal.
2. A new table, a calculation and the service follow, each as its own guide says.
3. Write the line of the route, and run `node tooling/build/gen.mjs`, which puts a new file on the list of routes.
4. Write into `src/page/api/dependsOn.ts` what else on a screen a change makes old.
5. Test it through `app.ask`, refusals included.

## What the checks hold

**Source:** `tests/plugins/conventions/api.ts`

| Check | What it refuses |
| --- | --- |
| `tests/plugins/conventions/api.ts` | a contract without its route file or the other way round, a handler that asks two services or decides something, a type of a contract written by hand, an address out of shape |
| `tests/plugins/conventions/asked.ts` | an endpoint no test asks, an error code no test sees; only after a whole run |

## Rules

### 1. One file per resource

**Do:** Give a resource one file in `src/contracts/` and one of the same name in `src/entrypoints/api/routes/`, its endpoints in one object named after it; what several resources say of a day, an id or a typed text stands in `src/contracts/fields.ts`.
**Why:** Whoever has the address finds the contract, the route and the test without searching.

### 2. A route asks one service

**Do:** Let a route take the input apart, call one method of one service and wrap what it answers; no `if`, no loop, no calculation.
**Why:** What is decided in a route is decided nowhere else, and the next caller of the service does without it.

### 3. The same verbs everywhere

**Do:** Call endpoints and the methods of their services `list`, `get`, `save` and `remove`, unless they really do something else, and then after what that is (`saveFromScale`).
**Why:** `answer(row)`, `one(row)` and `take` beside `save` had to be looked up each time.

### 4. A schema and its type share one name

**Do:** Write `export const Reading = z.object(…)` and `export type Reading = z.infer<typeof Reading>`, and `ReadingInput` for what is sent; the shape of a thing the rules speak of too stands once in `src/domain/` and the contract takes it from there.
**Why:** The targets of a day were written as a type for the rules and as a schema for the answer, and a new field had to be remembered in both.

### 5. Every refusal is named

**Do:** Throw `AppError` with a code of `src/core/errors.ts`, list the codes an endpoint can answer in its `errors`, and add a code only when a screen treats it differently.
**Why:** A screen compares the code, never the English sentence behind it, and a code that is not in the contract fails the test that meets it.

### 6. Say which day is meant

**Do:** Take `Today` only where the phone means today, `CalendarDay` where a screen may ask for any day, and an id by `ById('reading')`.
**Why:** `Today` stood in the schema for any day of the diary, and a day long past became today without a word.

### 7. A limit is one number

**Do:** Read a limit from `src/config/`, in the contract and wherever else it is needed.
**Why:** The limits 20 and 400 were written in the schema and again in the service.

### 8. The order of fields is part of the contract

**Do:** Spread shared fields where they stood (`...Origin.shape`) instead of putting them in front with `extend`.
**Why:** Wrong input is reported in the order of the fields, and a screen shows the first.
