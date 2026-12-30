# Engine

**Source:** `src/entrypoints/`, `docs/decisions/0002-contracts-and-a-scope.md`, `mobile/`.

There is no server. What would be one runs in a Web Worker inside the page:

```
screen (src/app, src/features)
  -> src/page/api/ask.ts            a question to an endpoint of src/contracts
  -> src/page/api/engine.ts         sends it to the worker
  -> src/entrypoints/worker         opens the database, passes the question on
  -> src/entrypoints/api            finds the handler, checks the input against the contract, calls one service
  -> the layers                     what the app does; which may call which is in the decision
  -> PGlite                         Postgres in the worker, its files in the web view's private storage
```

The files ending in `.gen.ts` are written by `tooling/build/gen.mjs`; adding a handler file is enough to add
its addresses. `src/page` is what every screen needs and only the page has; the engine never imports it.

A second worker, `src/entrypoints/mark`, moves the logo wherever somebody waits, so the picture goes on while the page is
busy: on the first screen, and in `MovingMark` of `@/components/ui` everywhere else. A new move is a file in `src/entrypoints/mark/moves` with its name in `src/config/markMoves.ts`, and has to begin and end as the logo.

## Storage

PGlite keeps its files in the web view's private folder (OPFS), or in IndexedDB where that is missing. The store under it
is ours, on the same files as PGlite's own: `src/entrypoints/worker/SafeOpfsFS.ts` answers Postgres, `DatabaseFiles.ts`
keeps the files and `DatabaseTree.ts` says which is which. `tests/entrypoints/worker/SafeOpfsFS.test.ts` and
`tests/entrypoints/worker/SafeOpfsFS.pool.test.ts` hold it to this:

- **Never out of files.** Postgres opens files in the middle of a statement, where a browser can create none, so spare ones
  are kept open. When a statement needs more, the rest waits in memory and is a real file before the answer goes out.
- **An answer means it is on disk.** The list of which file is which (`state.txt`) has a second copy, because an app killed
  while the list is written would otherwise start empty.
- **The old database stays until the new one is whole.** A first start and a restore unpack into a folder of their own
  (`portion`, `portion-2`, ...), and only then is the one before deleted.

## Rules

### 1. A fact is a column, a preference is a setting

**Do:** Give anything a chart or a formula could want the history of a column or a table of its own, and put only choices about the app into `settings`.
**Why:** A setting has no past, so a target or a body weight kept there would rewrite last month every time it changes.

### 2. The database changes by migration only

**Do:** Edit the schema, run `npm run db:generate`, and read the SQL it writes; never edit a migration that a phone may already have run.
**Why:** The only copy of somebody's diary is on their phone, and nobody can repair it from here.

### 3. Without network, everything but a lookup works

**Do:** Let only a lookup the person asked for touch the network, and answer the rest from the phone.
**Why:** The app is used in shops and kitchens with one bar of signal, and a diary that waits is not filled in.

### 4. One way to do a thing

**Do:** Call the service that already does it, and extend that one when it nearly fits.
**Why:** The old app had a server path and a phone path for the same request, and they gave different totals.

### 5. A setting is one entry of a table

**Do:** Add it to the file of its subject in `src/config/settings/` with its default and its limits, and read it from `user.settings`, which always has every one.
**Why:** With the default repeated in each screen, changing it in one of them would show one time and remind at another; and only what a person changed is stored, so a better default reaches everybody else.
