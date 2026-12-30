# Services

## What this is

**Source:** `src/services/body/ReadingService.ts`

A service is what the app does: one class for one matter, its methods in the words of the endpoints. Copy
`src/services/body/ReadingService.ts`.

## What the checks hold

**Source:** `tests/plugins/conventions/services.ts`

| Check | What it refuses |
| --- | --- |
| `tests/plugins/conventions/services.ts` | a file without exactly one class of its name ending in `Service`, anything else beside it but imports, a field that is no other service, repository or client, `scope.use` inside of a method |
| `tooling/eslint/transaction-scope.mjs` | a write inside `this.transaction` that goes past `tx` |
| `tests/plugins/conventions/ownEndpoint.ts` | a test of a service that asks nothing this service answers |

## Rules

### 1. One class and nothing beside it

**Do:** Put into the file its imports and one class that extends `Service`; a list or a limit goes to `src/domain/` or `src/config/`, and a calculation to `src/rules/`.
**Why:** A helper beside a class is found by nobody else, gets written a second time, and is never tested alone.

### 2. The first lines say whom it works with

**Do:** Name each other service, repository and client in a field, `private readonly readings = this.scope.use(ReadingRepository)`, and reach nothing in any other way.
**Why:** The first screen of the file then tells what a change here can touch, and inside a transaction all of them work on it.

### 3. Two services never name each other

**Do:** Give the part both need to a third service, or ask the repository directly.
**Why:** Making one makes the other, without end.

### 4. A row never leaves the service

**Do:** Turn a row into the shape of the contract in a private method named after what it makes, `toReading(row)`, that picks each field.
**Why:** A column added for the database would otherwise reach a screen, and the export of the diary with it.

### 5. More than one write is one transaction

**Do:** Wrap them in `this.transaction(async (tx) => …)` and ask everything in there of `tx`.
**Why:** A phone is switched off at any moment, and half a day copied is worse than none.

### 6. What the person means by a day

**Do:** Take today from the `date` of the question, and the day of a stored moment from `dayOf(moment, dayStartHour)`; never read it from `toISOString()`.
**Why:** Around midnight that is the day of UTC, not the person's.

### 7. A service decides, a rule calculates

**Do:** Fetch, hand the values to a function of `src/rules/`, store and answer what comes back.
**Why:** A formula in a service can only be tested through a database, so its edges are not tested at all.

### 8. Without network, everything but a lookup works

**Do:** Let only a lookup the person asked for reach a client, and answer the rest from the phone.
**Why:** The app is used in shops and kitchens with one bar of signal, and a diary that waits is not filled in.
