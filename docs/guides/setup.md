# Setup

## What this is

**Source:** the owner's requests, and `docs/decisions/`.

Gramiette learns what a body burns and lives entirely on one Android phone: food, body weight, what somebody does, and the
energy model that turns them into targets. There is no server, no account and no sync. The screens are a static site, the
engine is a Web Worker with a Postgres database (PGlite) in the phone's private storage, and Capacitor makes both an
app. Food comes first. The ways somebody goes are recorded, without the gym, plans for training, steps or heart rate
(`docs/decisions/0011-only-ways-are-recorded.md`).

## Commands

**Source:** `package.json`, `tooling/`.

| To | Run |
| --- | --- |
| install | `npm ci` |
| work on it in a browser | `npm run dev` (builds the engine first, and again whenever its code changes) |
| build the site and the engine | `npm run build`, or one step of it: `node tooling/build/build.mjs worker` |
| check everything but the tests | `npm run check`: format, ESLint, types, unused code, the project's own conventions |
| test | `npm test` |
| put a changed file in shape | `npm run tidy -- <file>` |
| draw the shapes that stand there while screens wait | nothing: the build does it. By hand: `node tooling/build/build.mjs looks` |
| see whether anything moves when the answers come | `npm test tests/tooling/look`; in a browser, slowed down: `node tooling/look/waits.mjs /progress --pictures <folder>` |
| look at screens with a month of sample data | `node tooling/look/shots.mjs <folder> / /library --fr --light --w 320 --text 200` |
| tap, pull, zoom, film and time the built app | `node tooling/look/drive.mjs <folder> tap:=Activity shot:activity` |
| film how screens slide, frame by frame | `node tooling/look/films.mjs <folder>`, after any change to the page stack |
| change the tables | edit the schema, then `npm run db:generate` |
| see the built site as the phone does | `npm run serve` |
| draw the icons again from the mark | `node tooling/build/icons.mjs` |
| check the wiki | `node tooling/build/wiki.mjs --check` |
| build the app | `npm run apk` (needs JDK 17 and the Android SDK) |

A page only opens over https or on localhost: the database, the camera and random ids need a secure context.

## Rules

### 1. One heavy command at a time

**Do:** Run one build, test run, type check or browser at a time, with vitest at the workers its config sets, and check free memory first.
**Why:** The whole suite takes 3 to 4 GB with a Postgres in each of its four workers, and two such commands together have frozen the owner's laptop.

### 2. Slow commands run in the background

**Do:** Start anything over ten seconds in the background with its progress printed, and go on with other work until it reports.
**Why:** A silent or blocking command leaves nobody able to say how far it is, and the time is lost.

### 3. The running preview never breaks

**Do:** Keep every save compiling while a dev server is in use: write the new file beside the old one, switch the route in one edit, then delete the old one.
**Why:** The owner follows the work on a phone, and one page that does not compile takes the others down with it.

### 4. Reproduce first, fix the cause

**Do:** See a fault happen before changing anything, name its cause, and fix it where it starts, checking everything else that uses the same code.
**Why:** The engine once failed to start because a long-running server still used an older build script; the message pointed at the worker, which was fine.

### 5. Done means it ran

**Do:** Call work done after running it the way a person uses it: the test, the screen at several sizes, the app on a phone; say plainly what was not checked.
**Why:** Code that compiles and a screen that opens are different claims, and the second one is what was asked for.

### 6. Nothing about a person leaves the phone

**Do:** Use the network only for a lookup the person makes, words typed into the food search included, and for the pictures of products in lists and on Today; send the thing looked up and the app's name, never who asks. A new request goes into `docs/privacy.md` in the same edit.
**Why:** That promise is why there is no account, and it has to hold in every feature, not in most.

### 7. The check is clean before anything else goes on

**Do:** Run `npm run check` after each change that compiles, fix what it finds at once, and only then build, measure, show or start the next thing. Tests that pass do not stand in for it.
**Why:** Lint errors were put aside as "only style" while builds and tests went on. The rules are what keeps the code from decaying, and they only do that when none waits. So the end of a session's work, a commit and an APK all refuse a check that is not clean.
