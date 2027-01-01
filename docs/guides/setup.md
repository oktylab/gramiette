# Setup

## Runtimes

**Source:** `src/backend/entrypoints/worker/`, `mobile/android/`

Gramiette learns what a body burns from its food and its weight. It has no server, no account and no sync.

| Runtime | Entry point | Runs on |
| --- | --- | --- |
| The screens: static pages built by Next | `src/app/` | A browser, or the web view of the app |
| The engine: endpoints, services and a Postgres database (PGlite) | `src/backend/entrypoints/worker/` | A Web Worker of the page, its files in the private storage of the browser |
| The Android app: Capacitor around both | `mobile/android/` | The phone |

A page opens only over https or on localhost: the database, the camera and random ids need a secure context.

## Rules

### 1. One heavy command at a time

**Do:** Run one build, test run, type check or browser at a time, and look at the free memory first.
**Why:** The whole suite takes 5 to 6 GB, a Postgres in each of four workers, and the lint 4; two such commands together have frozen a laptop of 15 GB.

### 2. The check is clean before anything else goes on

**Do:** Run `npm run check` after each change that compiles, and fix what it finds before building, measuring or starting the next thing.
**Why:** Lint errors were put aside as only style while builds and tests went on, and a commit is refused until they are gone.

### 3. The running preview never breaks

**Do:** Keep every save compiling while a dev server is in use: write the new file beside the old one, switch the route in one edit, then delete the old one.
**Why:** The owner follows the work on a phone, and one page that does not compile takes the others down with it.

### 4. No script drives a browser

**Do:** Look at a screen in the running app by hand, and write no script that opens a browser, in the project or beside it.
**Why:** Agents wrote about 400 of them, each guessing anew what to tap, and the owner waited through every wrong guess; what can be tested without a browser is a test.
