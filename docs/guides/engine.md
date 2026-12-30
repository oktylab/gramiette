# Engine

## The way of a question

**Source:** `src/entrypoints/`, `src/page/api/`, `docs/decisions/0002-contracts-and-a-scope.md`

There is no server. What would be one runs in a Web Worker inside the page:

```
screen
  -> src/page/api/request.ts        a question to an endpoint of src/contracts
  -> src/page/api/engine.ts         sends it to the worker
  -> src/entrypoints/worker         opens the database, passes the question on
  -> src/entrypoints/api            finds the handler, checks the input against the contract, calls one service
  -> service, repository, rules     what the app does; which may call which is in the decision
  -> PGlite                         Postgres in the worker, its files in the web view's private storage
```

The files ending in `.gen.ts` are written by `tooling/build/gen.mjs`; adding a handler file is enough to add its
addresses. `src/page` is what every screen needs and only the page has, so the engine never imports it.

## The moving mark

**Source:** `src/entrypoints/mark/`, `src/config/mark.ts`

A second worker moves the logo wherever somebody waits, so the picture goes on while the page is busy: on the first
screen, and in `MovingMark` everywhere else.

## Storage

**Source:** `src/entrypoints/worker/`, `tests/entrypoints/worker/`

PGlite keeps its files in the web view's private folder (OPFS), or in IndexedDB where that is missing. The store under it
is ours, on the same files as PGlite's own: `SafeOpfsFS` answers Postgres, `DatabaseFiles` keeps the files and
`DatabaseTree` says which is which.

## What travels in the app

**Source:** `src/clients/shipped/`

The food tables and the pictures of the map are files of the app, read by `src/clients/shipped/`. What Java does around the
engine stands in `docs/guides/phone.md`.

## Rules

### 1. The engine never knows the page

**Do:** Let the worker answer endpoints and nothing else, and import nothing of `src/page/`.
**Why:** The same engine runs in a test, in a browser and in the app, and only one of them has a phone.

### 2. An answer means it is on disk

**Do:** Write every changed file and the list of which file is which (`state.txt`, kept twice) before an answer leaves the worker.
**Why:** An app is killed at any moment, and one that died while the list was written would otherwise start empty.

### 3. Never out of files

**Do:** Keep spare files open, and let a statement that needs more wait in memory until they are real files, still before its answer.
**Why:** Postgres opens files in the middle of a statement, where a browser can create none.

### 4. The old database stays until the new one is whole

**Do:** Unpack a first start and a restore into a folder of their own (`portion`, `portion-2`), and delete the one before only when the new one opened.
**Why:** The database is the only copy of somebody's diary.

### 5. A move of the mark begins and ends as the logo

**Do:** Write a new move into `src/entrypoints/mark/moves/`, add its name to the list, and draw the logo in its first and last picture.
**Why:** Moves follow each other by chance, and the picture jumps where one of them does not close.
