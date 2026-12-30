# Setup

## What this is

**Source:** `README.md`, `docs/decisions/`

Gramiette learns what a body burns and lives entirely on one Android phone: food, body weight, what somebody does, and
the energy model that turns them into targets. There is no server, no account and no sync. The screens are a static
site, the engine is a Web Worker with a Postgres database (PGlite) in the phone's private storage, and Capacitor makes
both an app. Food comes first. What is recorded beside it are the ways somebody goes, without the gym, plans for
training, steps or heart rate.

## Commands

**Source:** `package.json`, `tooling/build/`

| To | Run |
| --- | --- |
| install | `npm ci` |
| work on it in a browser | `npm run dev`, which builds the engine first and again whenever its code changes |
| check everything but the tests | `npm run check`: ESLint, format, types, unused code, conventions |
| check the conventions alone | `npm run conventions` |
| test | `npm test` |
| put a changed file in shape | `npm run tidy -- <file>` |
| write the lists of routes, texts and migrations again | `node tooling/build/gen.mjs`, after adding a file of one of them |
| change the tables | edit the model, then `npm run db:generate` |
| build the site and the engine | `npm run build`, or one step of it, as `node tooling/build/build.mjs worker` |
| draw the grey shapes of screens that wait | `node tooling/build/build.mjs looks`, which every build does by itself |
| open the built site as the phone does | `npm run serve` |
| draw the icons again from the mark | `node tooling/build/icons.mjs` |
| build the app | `npm run apk`, which needs JDK 17 and the Android SDK |

A page only opens over https or on localhost: the database, the camera and random ids need a secure context.

## What Claude Code runs by itself

**Source:** `.claude/settings.json`, `.claude/hooks/`

A command is looked at before it runs, and one that would lock the terminal goes to the background. Both hooks for
commands are copies of those of the owner's other projects: change them there and copy them here whole.

## Rules

### 1. One heavy command at a time

**Do:** Run one build, test run, type check or browser at a time, with vitest at the workers its config sets, and check free memory first.
**Why:** The whole suite takes 3 to 4 GB with a Postgres in each of its workers, and two such commands together have frozen the owner's laptop.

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

**Do:** Call work done after running it the way a person uses it: the test, the screen at several sizes in both themes and languages, the app on a phone; say plainly what was not checked.
**Why:** Code that compiles and a screen that opens are different claims, and the second one is what was asked for.

### 6. Nothing about a person leaves the phone

**Do:** Use the network only for a lookup the person makes, words typed into the food search included, and for the pictures of products in lists and on Today; send the thing looked up and the app's name, never who asks. A new request goes into `PRIVACY.md` in the same edit.
**Why:** That promise is why there is no account, and it has to hold in every feature, not in most.

### 7. The check is clean before anything else goes on

**Do:** Run `npm run check` after each change that compiles, fix what it finds at once, and only then build, measure, show or start the next thing. Tests that pass do not stand in for it.
**Why:** Lint errors were put aside as "only style" while builds and tests went on. The rules keep the code from decaying only when none of them waits. No hook runs the check, so whoever changes the code runs it.

### 8. A browser is opened by hand, once

**Do:** Look at a screen in the running app, and write no script that drives a browser, in the project or beside it.
**Why:** Agents wrote about 400 of them, each guessed anew what to tap, and the owner waited through every wrong guess; what can be tested without a browser is a test.
