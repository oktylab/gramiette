# Code overhaul

> DO NOT FOLLOW: finished 2026-12-31.

**Started:** 2026-12-28

## Goal

Whoever opens the repository, a person or an agent, knows where a thing stands before searching for it, reads the reasons
of a folder before writing in it, and is told by a check when the code leaves the system. The app looks, works and waits
as it did.

The structure, folder by folder, is decision 0023. The order of the work is: everything moves at once by a script that
holds the old and the new place of each file and rewrites the imports; then the types, the checks and the tests are put
right for the whole code at once; then several agents, each with an area of its own, merge what stands twice, take the
values from the tops of the files and set the separators; the comparison with the app before comes once, at the end.
Nothing is moved file by file, and the whole test run is not repeated after each step. Nothing is pushed.

## Sources

- The owner's own backend, whose guides, rule files, checks and record skill this follows.
- The owner's request of 2026-12-30: docs as in that backend, a system for each folder of the code, no comments, no scripts that drive a browser, nothing new and nothing taken away.
- The owner's words of 2026-12-30 on the structure, approved the same day: the front end, the back end and what both share stand apart, few folders at the top, the same folders in each feature, no values at the top of a file.
- The owner's words of 2026-12-30 on the rest: the old name of the app is nowhere, nobody but the owner has data so old versions need no code, each file has the two full lines of slashes above its parts, and the stylesheets get the same care.
- The owner's words of 2026-12-30 on what comes after the move: the back end alone, the front end alone and each feature are looked through for what stands twice and what can be simpler and faster; tables and enums as easy to read as those of the owner's own backend; few configurable components instead of many small ones; imports that go one way.
- The lists of the six readers of the code, one line for each file, value, schema and copy: `.build/overhaul/architect/readers/`, with the old and the new place of each file in `final.txt` beside them, what is merged or deleted in `later.txt`, and the brief for the agents in `build-brief.md`. The folder is not in the repository and goes when the plan is archived.
- The owner's words of 2026-12-30 on what to add: the comparison of the drawn pages stays as a check; the Android part gets tests when that needs no heap of new libraries; all looks go to Tailwind, no stylesheets of our own; the waiting screens become simple grey shapes on a small library, and nothing is remembered or made from the real parts any more, which the owner called over-engineered; speed and memory are looked at. No code is removed only to have less of it, and nothing is committed.
- The first form of this plan of 2026-12-28, approved by the owner, with its one component and one class per file.
- The owner's words of the evening of 2026-12-30 on the database: the tables come first and decide the rest; one table of records in place of four, activities broad and typed for each kind because the gym comes later, no more tables than now, the behaviour as it is. Later the same evening: recipes become foods too, tried on a copy first; exports and backups of the old app do not open in the new one.

## Requirements

- **R1.** Every folder of the code has a guide with numbered rules, a rule file that orders to read it, and a check that lists what it refuses.
- **R2.** Guides, decisions and plans have one shape each, and a check refuses any other.
- **R3.** A file stands where its name and its subject say, and imports go one way.
- **R4.** The code holds no comment, and the reasons stand in the guides.
- **R5.** What a session learned about the project is written down by a skill, with the owner's yes.
- **R6.** Every screen, every shape that waits, every address, the database and what the phone keeps are as before.
- **R7.** What stood twice stands once, what nobody uses is gone, and no script drives a browser.
- **R8.** No file has values at its top: a value stands where it is used, or in the config of its subject.
- **R9.** Every file has the two full lines of slashes above its parts, where they help the eye, stylesheets included.
- **R10.** Tables, schemas and enums read as those of the owner's own backend do, from top to bottom, without a second file.
- **R11.** A component is configurable and serves its whole family; no row of small files says one thing in pieces.
- **R12.** The old name of the app is nowhere, and no code serves the data of an older version.
- **R13.** The name of a file, a component and a hook says which feature or family owns it, and no two files of the front end share one.
- **R14.** A component file holds its props and the component, a hook file its types and the hook, a class file its types, the class and its one object.

- **R15.** A look is written in the component that has it, in the words of Tailwind; a stylesheet holds only what Tailwind takes from one (the tokens, keyframes) or what no element of ours carries.
- **R16.** A change that alters a drawn page is told by a check, which names the page.
- **R17.** What waits shows one of a few shared grey shapes, drawn with a library, and a screen says only which.
- **R18.** The first load of the app and the memory of the development server have a known cause and a limit.
- **R19.** An address says which contract it belongs to and what happens there, the same way everywhere, and a check holds it.
- **R20.** A screen can be used by somebody who hears it or has only a keyboard: names, roles, headings, labels and contrast are held by a check that uses a library.
- **R21.** "Not given" and "given as undefined" are two things for TypeScript (`exactOptionalPropertyTypes`).
- **R22.** A folder of the front end holds a group that somebody looks for as a group; none stands there for one file alone.
- **R23.** Classes of Tailwind are judged and put right by the known plugin for it, and no rule of ours does what it does.
- **R24.** Screens read, keep and change data with TanStack Query as its documentation says, and nothing of ours stands in for it.
- **R25.** What somebody says or measures about themselves on a day stands in one table, `records`, with a kind and data typed for that kind, and every service that needs it goes through the same few methods.
- **R26.** The table of activities holds nothing that belongs to one kind alone: what a kind has of its own is data typed for it, and a new kind, as the gym that comes later, needs a description and no new column.
- **R27.** A recipe is a food of the person's own that also has ingredients, in the table of foods, if a copy of the app shows that the code gets simpler by it.
- **R28.** A test tells a behaviour somebody would notice, from start to end and with all it checks in one place, and does not break when only the code changes; the conventions and the guide of the tests lead there by themselves.
- **R29.** Nothing stored, configured or asked from outside rests on a type alone: what stands as data in a column is checked, a fixed list is an enum, a setting cannot be changed at run time, and each provider has its own connection and limit.
- **R30.** What several screens draw is one component of the kit, and a component of the kit knows no thing of the app: one part for every choice, one button for every plain button, and a row that is swiped takes any action on either side.
- **R31.** The owner knows what is wrong with the code of the map before anybody changes it.
- **R32.** Every fault found in the map is mended, each with a test that showed it first, and its library stays at one version until somebody chooses another.
- **R33.** The emoji of the app come from one library in the repository, Google's animated Noto Emoji with our own beside them. One moves only where that says something, is quick and never jumps, and only those the app shows travel with it.

## Open questions

None.

## Tasks

- [x] T1. The engine is one class for each matter, each endpoint is described once, and calculations are rules (R3).
  - Read: how the owner's backend divides its layers, and what each service did beside its matter.
  - Prove: every endpoint answers as before, by the tests and by recorded answers.
  - Decide: how a class gets what it needs without a list of all services.
  - Found: layers and scope as in decision 0023; no provider and no list; the tests ask through the endpoints.
- [x] T2. Comments are gone and their reasons are kept (R4).
  - Read: every comment, sorted into reasons, units, sources and repetitions.
  - Prove: a comment is refused, and every number of the energy model and of the ways is explained in a guide.
  - Decide: which marks for tools have to stay.
  - Found: three of four repeated the code; units and sources became tables in the guides of energy and ways; only separators and switches with a reason stay.
- [x] T3. A skill records what a session learned (R5).
  - Read: how the skill of the backend proposes, asks and writes.
  - Prove: it points to folders and shapes that are here.
  - Decide: what it may write without asking.
  - Found: it proposes, and writes only on the owner's yes; a no is kept with its reason.
- [x] T4. Guides, decisions and archived plans follow the shape of the backend (R2).
  - Read: every document and the check of the backend for each kind.
  - Prove: a document out of shape is refused with a line that says how to put it right.
  - Decide: which facts of the old guides are still true.
  - Found: nineteen decisions and seven plans were brought into shape; the changelog and the privacy page moved to the root, where people look for them.
- [x] T5. The old name is gone, and the code for older versions with it (R12).
  - Read: every place with the old name, and what a phone with an older version needed.
  - Prove: the Android app compiles and its tests pass, and the new database is made from the tables alone.
  - Decide: whether a phone keeps its diary over the change of the id.
  - Found: the id is `io.github.oktylab.gramiette`, so the phone sees another app that begins empty; the seventeen migrations are one, with the date of the last, so that a whole backup of 2.0.2 should still open, which nobody has tried; export files of before are refused.
- [x] T6. Every file stands in its new place, moved in one step (R3, R6).
  - Read: the list of places, and every tool, check, guide and rule file that names an old folder.
  - Prove: types, checks and all tests pass as before the move, and the build makes the same app.
  - Decide: the few places the list leaves open.
  - Found: 1,057 files moved in one step. All 2,773 tests pass, the first load is 1,398,046 bytes against 1,440,299 before, and 230 pages drawn from the old and from the new code are the same letter by letter, both as they wait and as they stand there; the two pages that nothing led to are gone.
- [x] T7. The checks hold the new structure (R1, R3, R8, R9).
  - Read: which old checks watch folders that are gone.
  - Prove: each new or changed check fails on a planted mistake.
  - Decide: which rules a check can hold and which only a reader can.
  - Found: `tests/plugins/conventions/places.ts` holds which files a folder takes, `tests/plugins/conventions/frontend.ts` and `tests/plugins/conventions/shared.ts` who may use them, and `tooling/eslint/scopes/layers.ts` which way an import goes; planted files and imports were each refused. Whether a name is a good one only a reader can say.
- [x] T8. Values leave the tops of the files, and what stood twice stands once (R7, R8, R6).
  - Read: the lines of the readers for the area, with the code beside them.
  - Prove: no file is left on the list of the check, and the tests of the area pass with values written out by hand.
  - Decide: for each value whether it is written in place or belongs to a config.
  - Found: no value stands at the top of a file but in a config, an enum or a schema, which a check holds; tests write their values out by hand; the texts of the two units, of the reminders and of the kinds of a way stand once.
- [x] T9. The back end is simpler and easier to follow (R10, R7, R6).
  - Read: the models, schemas and enums of the owner's own backend, then each area of this one from the address to the table, with the time each question takes.
  - Prove: every endpoint answers as before, and the slowest questions are no slower.
  - Decide: which tables and shapes change, now that no old data has to be carried.
  - Found: 102 recorded answers of the endpoints are equal to those before, and copying a day takes 3.8 ms instead of 9.8, changing a recipe 2.8 instead of 5.0, correcting the profile 13.4 instead of 18.2; tables, schemas and enums read from top to bottom in one file each.
- [x] T10. The components of the front end are few and configurable (R11, R7, R6).
  - Read: each feature and the shared components, side by side with those that look alike.
  - Prove: every screen looks and moves as before.
  - Decide: which small parts are one component with a setting, and which only look alike.
  - Found: each shared look has one component with settings, and features wear the looks of nobody else: 194 such places became 3. The number of lines hardly changed, because a component a file costs imports and props; the owner prefers that to less code.
- [x] T11. Names say who owns a thing, and a file holds one kind of it (R13, R14, R6).
  - Read: the rules on names in the guide of the code, then each component and hook with something beside it.
  - Prove: the drawn pages are the same as before, and each new check fails on a planted mistake.
  - Decide: the names that read badly with their owner in front.
  - Found: 861 files and 777 exports got their owner in front in one step; all 412 drawings stayed the same. No two files share a name, parts of twelve lines that only draw stand in the file that uses them, and the same function twice is refused.
- [x] T12. All looks are in Tailwind (R15, R9, R6).
  - Read: the documentation of Tailwind on tokens, own utilities, variants and what belongs into a class, then each stylesheet with the elements it reaches, the states and the places where one element changes another.
  - Prove: every element of every drawn page, in every state, size and theme a rule asks for, ends with the same declarations as before, and a new rule in a stylesheet is refused.
  - Decide: what stays in the one stylesheet and why, how a component writes its looks and settings, and what the shared tokens are called.
  - Found: of 6,706 lines in 22 stylesheets one sheet of 768 is left with the tokens, the themes, the ground rules and the movements. 594 drawings were compared in 3.3 million conditions; the 432 looks that differ are other spellings of the same value or elements that were put together, and no word changed. One thing looks different on purpose: a day over its target had a divider of 22 pixels in the bar of the week, through a rule meant for the number of the day, and now has 2 like every other bar. The sheet of the map library beats every class of ours, which is in the guide.
- [x] T13. Guides, rule files and decisions describe the new structure (R1, R2, R4, R5).
  - Read: each guide against the code as it is then, and the decisions that the new one replaces.
  - Prove: the check of the documents passes, and no guide names a place that is gone.
  - Decide: which guides are joined and which are new.
  - Found: every guide was read against the code after the last change, and every path, function and command a guide names exists. Of 31 decisions the 13 that still hold are left. Rule files and guides are written as in the owner's own backend: a rule file only points at its guide, a guide says what to do and why, and what a check says itself stands in no guide.
- [x] T14. The app is compared with the one before (R6, R7).
  - Read: what differs in a picture by nature, as the time and the moving logo.
  - Prove: pictures of every screen in both themes and languages and the shapes that wait are the same, and the whole check, all tests, the build and the Android app pass.
  - Decide: whether the map still loads only when it is needed and the first load is no larger.
  - Found: the check, all 1,723 tests, the 412 drawings, the build and the Android tests pass in one run, and again after a fresh install. The drawings were compared at each step since the first move, in both languages, finished and waiting; what differs was wanted: the grey shapes, the star of a recipe, the emoji, the names of buttons that came to the kit. The map still loads only when it is needed. The start loads 1,346 kB of JavaScript, 450 kB packed, against 1,292 and 431 in 2.0.2, which is the library that holds the data. Nobody has opened the app in a browser or on a phone since; only a phone can show how the films, the map and a long recording feel.
- [x] T15. The checks of names, copies and parts are ready before the code is (R13, R14, R7).
  - Read: each rule on names, kinds of files and stylesheets against the code as it is.
  - Prove: each new check fails on a planted mistake, and the renaming works on a copy.
  - Decide: when each check is switched on.
  - Found: the checks are written and wait for the code: owned, copies, enums, parts, looks, selectors, verbs and proof in the folder of the conventions, each switched on when it finds nothing any more. The renaming of files and exports was tried on a copy: 1,126 files and 1,154 names in one step of a few minutes, and only five names met another one.
- [x] T16. The comparison of the drawn pages is a check of the project (R16).
  - Read: how the pages are drawn without a browser, and what in them changes by itself.
  - Prove: a changed class, a lost element and a changed text on one page are each told with the name of the page, and two runs of the same code say nothing.
  - Decide: what is kept in the repository to compare with, and how a wanted change is accepted.
  - Found: `tests/plugins/drawnPages.json` holds a hash for each of the 412 drawings, 21 kB instead of 4 MB of pages; `npm run draw` shows each kind of change once with its element, old and new and its pages, drawing the last commit when the old pages are not on the machine, and `npm run draw keep` accepts. Moment, time zone and ids are held while drawing, and React draws as on the phone, because its development output holds the line numbers of the code. It takes 5 seconds and is a part of the check. The stylesheet stays out: once the looks are classes of Tailwind, a changed look is a changed class.
- [x] T17. The Android part has tests of what it decides by itself (R6).
  - Read: which classes hold a decision and which only call the phone.
  - Prove: a planted mistake in the recorder, the backup and the reminders fails a test.
  - Decide: what cannot be tested with plain JUnit, which is the only library allowed, and stays without a test.
  - Found: 50 tests with JUnit alone, run before each APK. They showed four faults, now put right: after a torn line the next place was lost, a torn first line lost the whole way, setting the clock back took time off a way, and could delete the newest backup. The services, the plugins, the camera and the widget need Android and have no test; the reminders are decided by the page and tested there.
- [x] T18. The waiting screens are simple (R17).
  - Read: the source and documentation of the libraries that make skeletons, and what each place that waits stands for.
  - Prove: every page and sheet that waits today still shows a grey shape and offers another try after an error, and the first card of Today keeps its height.
  - Decide: which library, and the few shapes that serve every place.
  - Found: `react-loading-skeleton` 3.5.0, read in full, and used as it is (decision 0025). 25 files with 959 lines became 9 with 205, the shapes of the build and the memory of the phone are gone, and the JavaScript for it fell from 5.6 to 2.1 kB packed. The finished pages are the same but for the old wrappers and the bars in the line of days, which fill when their numbers come. The first card of Today waits in its own frame, which a test holds; nobody has seen it on a phone yet.
- [x] T19. Speed and memory have a cause and a limit (R18).
  - Read: what the development server compiles for its first page, and what the first load holds.
  - Prove: the numbers before and after, and a first load over the limit is refused.
  - Decide: the limit, and what is worth loading later.
  - Found: The memory was the cache of Turbopack on disk, which only grows: 2.7 GB in `.next/dev/cache` after the renaming. With it the first page took 24.6 s and 4.0 GB, and 1.3 GB of files read beside; without any cache 6.7 s and 2.2 GB, with a small one 1.2 s and 0.9 GB. Taken away one at a time, nothing else mattered: Tailwind reading only `src` or nothing at all, no source maps, lazy imports (6.1 to 7.5 s and 1.7 to 2.2 GB each); webpack took 14 s; `turbopackGc` left 2.8 GB on the disk and rose to 5.5 GB while it worked. So `npm run dev` throws `.next/dev` away when its cache is over 600 MB and no server runs. A start loads 1,272,490 bytes of JavaScript (424 kB packed), before 1,291,534 (431 kB), the same on every tab; counted are the script files named in the built page, without the 112,594 bytes for browsers that know no modules. The CSS is 118 kB, the font 36 kB. Largest: Next with React 552 kB; zod 115 kB, by the schemas; the texts in both languages 74 kB, by `translator.ts`; the icons 49 kB, by `UiIcon`; the parts for foods 37 kB and the words that find a picture 22 kB, by the sheet that adds food; the shared parts 32 kB; the maths of a way 29 kB, by the recorder; the screen of activities 47 kB, of today 23 kB. Later comes now what follows a street or slims a tile, with `@mapbox/vector-tile` and `pbf`. The rest is needed by the four tabs or the sheet, which open at once on purpose. `import * as z` would save 1 kB packed for 53 changed files, so it stays. The limits stand in `tooling/build/config/firstLoad.ts`: 610 kB of our own code, weighed in half a second by `npm run check load`, so also before a commit; 1,290 kB for the start and 1,420 kB for any page after `next build`, before the last good site is replaced. Both name what grew and the imports that lead to it.
- [x] T20. The folder of the tools has the order of the code (R1, R3, R4).
  - Read: every script, who calls it and what it writes.
  - Prove: each command gives what its forerunner gave, and planted mistakes are refused.
  - Decide: which tools are a command and which a step of one.
  - Found: a folder for each purpose, a file in the folder of the commands for each npm script, all in TypeScript under the rules of the app; decision 0024.
- [x] T21. The addresses of the back end are uniform (R19, R6).
  - Read: every contract with its callers, what a change makes old, and how standard interfaces name resources and actions.
  - Prove: every test and every drawn page is as before, what a change makes old is the same set as before, and a planted address, name or answer that breaks the pattern is refused.
  - Decide: the pattern of address, method, name of the endpoint and answer, and where it gives way.
  - Found: an address is the name of its contract, at most one key and at most one word, and the endpoint is called after the word or, without one, after the method. 27 contracts follow it, `habits` became `loggedFoods`, and the backup has a contract that the worker answers. Of 159 pairs of a change and what it makes old 145 are the same; the other 14 were an accident of shared beginnings and can never happen in the app. All 412 drawings are the same, and eight planted mistakes are refused. Rule 15 of the guide of the back end, decision 0026.
- [x] T22. Accessibility is a check (R20, R7).
  - Read: what the known libraries for accessibility can judge without a browser, and the contrast of the tokens in every theme and accent.
  - Prove: a button without a name, a skipped heading, a field without a label and a pale text are each refused, and no page has a finding.
  - Decide: which rules cannot be judged without a browser and stay out by name.
  - Found: axe-core judges every drawn page on happy-dom in the same run that compares them, for 4 seconds more, the rules of jsx-a11y are on and strict, and the contrast of the tokens is a test. 74 rules are proved by a planted mistake each, and 30 stay out by name because they need a size, a colour or the frame of a page. 12 faults were put right and three greys were moved until they pass, by at most 0.06 of lightness. The rule for the running app is in the guide of the tooling.
- [x] T23. The stricter setting for optional fields is on (R21).
  - Read: the 190 places it refuses, 115 of them in components and features.
  - Prove: the types are clean with it, and tests and drawn pages are as before.
  - Decide: where a field may be undefined, as a prop handed on, and where it is left out.
  - Found: the switch is on. Of about 200 places nearly all handed a value on and now say so; one was a real fault: with no target for water, changing another target wiped out the water just worked out. A test holds it. The rule of syntax that stood in for the switch is gone.
- [x] T24. The folders of the front end are as deep as they need to be (R22, R3).
  - Read: the folders with one file, and which files are looked for together.
  - Prove: a file is found from its name at the first guess, the drawn pages are as before, and a folder that serves one file is refused.
  - Decide: folder by folder whether it groups something or only adds a step; nothing is poured into one folder.
  - Found: 24 files stood alone in a folder; 22 stand beside the folders now and two joined the parts of the settings. A check refuses a folder for one file and two loose files of one subject. The areas of the back end and of what both sides share stay, as they are the same on every layer.
- [x] T25. The plugin for Tailwind judges the classes (R23, R7).
  - Read: its whole source and documentation, then our own check of classes.
  - Prove: a class that is unknown, doubled, against another, in the wrong order or put together from pieces is refused or put right, and our own rules for it are gone.
  - Decide: which of its rules are on, and which rules of ours it cannot take over.
  - Found: ten of its rules are on and five stay off, each with its reason in decision 0027, and our module with its reader of class strings is gone. The old names need no list: the plugin takes them out of the old sheets, so a name is unknown as soon as its rule is deleted. A rule of syntax keeps class strings where the plugin looks. 38 planted cases are refused or put right, no look differed in 451 drawings, and ESLint takes about 4 seconds and 140 MB more on 45 seconds and 3.2 GB. It found one dead class, two that never had a rule and 26 pairs that are one class. A size that changes with the screen has to stand outside the tokens with a fixed value, or the plugin writes the wrong name for a zero.
- [x] T26. TanStack Query holds the data of the screens (R24, R6).
  - Read: its whole source and documentation, then each place that reads, keeps, refreshes or changes data.
  - Prove: a new day keeps the old one until it is there, quick taps are not lost, a change makes the same answers old as before, and the finished pages are the same.
  - Decide: where keys, options and changes stand, what of its own standards replaces each part of ours, and the new limit of the first load.
  - Found: every question and change of the screens is an entry of a table in `src/frontend/queries/`, and our own store, its hooks and its refreshing are gone (decision 0028). The design was held against the source of the library, the articles of its maintainers and four other apps, and changed twice for it: an error is `unknown` until it is looked at, a misspelt setting does not compile, and two waits in one part are refused. The drawn pages are the same. It weighs 42 kB; a saved way comes later now and gives 24 of them back.

- [x] T27. Four tables are one table of records (R25, R6).
  - Read: the tables of the owner's other projects and how they type what is inside, the documentation of the database on data without columns, and each question the services ask today.
  - Prove: every endpoint and the backup answer as before, a wrong row of each kind is refused also when a file is read, and no question of a year of entries is slower.
  - Decide: what is a column and what is data, how a kind is described once, what the database itself refuses, and which repositories and services go.
  - Found: `records` has one row for each person, kind and day, and its data is checked by a shape in its column when it is written and when it is read (decision 0029). Four tables, five repositories and the setting of deleted readings are gone. The same 64 questions were asked of the old and the new code after a thousand days, three goals and 150 ways, also after an export and an import: all answers agree. A year of weights takes as long as before, but 700 days of notes take 4 ms instead of 2.6. Deleted readings and goals needed no exception: a skip is a record, and a goal ends where the next begins.
- [x] T28. Activities are ready for more kinds (R26, R6).
  - Read: every place that asks for the kind, and what a finished, a running and an imported activity need.
  - Prove: a recorded, a running and an imported way are as before to the metre and the second, a kind without a map needs no migration, and the compiler names every place that lacks its answer.
  - Decide: what every activity has, what the way has of its own, and what of decision 0011 still stands.
  - Found: two pieces of data and not one, because Postgres unpacks and writes a value as a whole: with one, a list of 90 days took 16 ms instead of 3. A distance is no longer cut to the seven digits of its old column, which moves it by a tenth of a millimetre. zod took 2.4 ms for the places of an hour, a loop takes 0.24 and refuses the same. The stored shape has to be wider than the endpoint, or a ride of 1,100 km could not end.
- [x] T29. A recipe is a food with ingredients (R27, R6).
  - Read: everything that saves, reads, searches, copies, deletes or shows a recipe or a food, on both sides.
  - Prove: on a copy first, that every answer, every drawn page and every old day is as before, that the values of a recipe cannot fall behind its ingredients, and that the code has fewer special cases and not other ones.
  - Decide: whether it goes into the app at all, what a food says about its ingredients, and which place alone may save a recipe.
  - Found: a recipe is a row of `foods` with one column more, and one function works out its nutrients and gives them together with its ingredients (decision 0030). A table, its repository, four endpoints and 390 lines are gone, and 20 places no longer ask which of the two they have. Eleven odd recipes answered the same before and after, also through an export and an import, but for what the owner chose: recipes have a star, are found by the search of foods, count among what was eaten last and are hidden when they are deleted. Ten drawn pages differ, by the star and by one kilocalorie that goes through 100 g as the diary always did. The price is a rule with an exception: a better formula needs a migration for recipes.
- [x] T30. The tests test behaviour (R28, R1).
  - Read: the tests of the owner's own backend at each layer, what authors of testing say, and every test of ours by its kind.
  - Prove: small faults planted in the code are caught as before, code that is only moved breaks fewer tests, and a test of the wrong kind is refused.
  - Decide: at which level each behaviour is tested, what one test holds, which rules of today go, how Testing Library, which the owner wants, stands under the pages of the tests, and how many tests that leaves.
  - Found: 3,274 tests are now 1,723 in 254 files, and catch more. Small faults were planted in every area and run against the old and the new tests: You 146 of 196 against 24, Progress, the wiki and the setup 40 of 52 against 15, Today, adding and the library 27 of 44 against 8, activities 22 of 44 against 12; in the engine 30 of 48 against 28 and 29 of 45 against 24. Pages are tested whole on the real engine through Testing Library, what no page shows at the endpoint, and only a formula or a rule with many cases at its function. A test of the wrong kind is refused. Every page test also fails when a field shows a letter late, when something shown turns grey again or when a page draws itself without end. Walking through whole pages showed faults no test had: digits lost while typing in a sheet, whole pages that turned grey again, an old weight saved as today's by the setup, an entry that came back at the end of its meal. The whole run takes 41 seconds and not the half minute that was the goal; React's development build, the database and finding buttons by name take the time. Some planted faults are still caught by nothing: most change nothing a person sees.

- [x] T31. What the engine stores, sets and asks for is checked (R29, R6).
  - Read: every column that holds data, what is written into it and how many rows a search, a day and a start read; every mark a food carries, on both sides; every setting of the engine and where it lies; how each provider is asked.
  - Prove: a wrong value is refused when it is written, what is stored today is read as before, a search, a day and the first start are as fast as before, and a column, a setting or a mark of the old kind is refused by a check.
  - Decide: which columns are checked when they are read too, by what the reading costs, and where the settings lie that belong to no area.
  - Found: 14 of 18 columns of data only had a type, and now each refuses what is impossible when it is written, with the same bytes stored and the same 78 answers on a year of diary with all tables. Fifteen are checked when they are read too. The nutrients and flags of an entry are not, because that made the history of a year take 264 ms instead of 198; nor are the settings, because `resolve` repairs an old one and a check would refuse to start. A search, a day and a year take what they took; an export takes 40 to 80 ms longer, an import 0.1 to 0.2 s, the first start with all seven tables 5 to 8 % more. Marks are one list, and three of the seven are stored and never read again: `no_nutrition_data`, `per_serving_only` and `filled_from_serving`. 217 settings could be changed while the app ran, not only those of the engine: a rule that asks for the type finds them all, which no pattern of text did. What belongs to no area stands in a folder `system` of the config. The old search of Open Food Facts is a provider of its own with its own time; it still counts into the ten searches a minute of the new one, because a budget of its own let "Try again" be pressed twice as often.

- [x] T32. The kit draws every choice, every plain button and every swipe (R30, R8).
  - Read: every button and choice a screen draws by itself, every use of the shared choices, buttons and swiped rows, and what each says to a screen reader.
  - Prove: every drawn page looks and says the same as before, a press and a swipe do the same, and a choice or a plain button drawn by hand is refused by a check.
  - Decide: what the one choice is given, which buttons of a screen are right to stay its own and why, and how a swiped row names its two sides.
  - Found: one choice with eight looks, told whether one or several are taken; the moving pill is a part of two looks and no component of its own. A swiped row names its sides start and end, each with a picture, a word, an act and whether the row leaves. What stays a button of its own is a thing with a place or a shape of its own, and its look stands in the config of its feature, which is what the check reads. The colours of the app stay a strip of their own, because it is scrolled and not tapped. Buttons that came to the kit shrink a little and answer at once when they are pressed.

- [x] T33. The code of the map is read and judged, and not changed (R31).
  - Read: all code that draws the map, the houses, the way and the places, what calls it, and its guide and decisions.
  - Prove: each thing that is called wrong is shown with its place, what it costs and what a change would risk.
  - Decide: nothing; the owner decides from the list.
  - Found: nothing was changed. Seven faults are shown by running the code itself, three of them in the real map library with a pretended graphics chip. The area where a way is unsure is gone on the flat map once the map has been in 3D. When the phone takes the memory of its graphics away, houses, shadows and that area do not come back. The line goes on being drawn, as often as the screen can, after a map with an unsure place is left. A second download that begins while the name of the first is looked up runs beside it, with eight requests at once instead of four, and the same place tapped twice is loaded twice. One damaged entry in the list of maps deletes the files of all maps. A map taken back after a finger held the notice counts as whole and has no files. The houses of a deleted map stay. The calculations are apart from the drawing, which is right, but 8 of their 34 files have tests of their own, and none covers the houses, the packs, the camera or the style. Four files use what maplibre-gl does not promise, and its version is not pinned. The order for mending: pin it, then the downloads, then how our layers are put on, then the loop.

- [x] T34. The faults of the map are mended (R32).
  - Read: the list of T33, the tests that showed each fault, and what the library promises about layers, losing the graphics and its own version.
  - Prove: each test fails on the code of today and passes afterwards, a planted mistake in the houses and in the packs of a downloaded map is caught, and an update of the library that breaks what we use of its insides fails a test.
  - Decide: how a layer is put on again after a new style or lost graphics, and when the unsure area is worked out while a way is recorded.
  - Found: all thirteen points of T33 were faults and are mended. Every layer is put on by one way that can run twice; what is asked of the map while the phone has its graphics is kept and applied when they come back, because the library then has no style and refuses every call. The area where a way is unsure is never out of date: a stretch that has not changed keeps the area it had, so while somebody goes only the last one is worked out again, and the working out gives the same to the last digit in a fifth of the time: five stretches, of which one grows, took 149 ms each second and take 13. A damaged entry of the list of maps is dropped alone, and files are deleted only by a name written down when the person deletes a map, never because nobody knows them. Houses go with their map and come back with it, and what builds them is begun again when it breaks. Shown on the way: a map that was asked to change while the graphics were gone threw an error into the page, and houses set to appear from far away did not. The library is pinned; three files lean on parts of it that it does not promise, and each part has a test that says which file to change. Left: a browser that cannot write files, as Safari before version 26, begins a download again at each start and never says why, and houses beyond the date line are drawn on its other side.

- [x] T35. The moving emoji are in the project and in the app (R33).
  - Read: every place that shows a still emoji today and what somebody does there, what makes a phone slow or a picture jump, and how the library takes its colours, its size and its time.
  - Prove: a long list scrolls and a page opens as before, less motion shows stills, an emoji that is named and missing fails the check, the built app holds no emoji it does not show, and one of ours can be drawn anew without touching the code.
  - Decide: which moments an emoji moves at, how often, and where it stays still; where the library lies; how a still and a moving one are the same picture.
  - Found: 1,902 emoji are in the library, 50 MB; 2,040 other skins of people and hands are left out. The app takes 98 of them, as stills with their colours worked out and as films: 3.5 MB, 0.9 MB packed. An emoji moves at three moments only, each an answer to what somebody just did with that very thing (decision 0031): food logged, picture chosen, weight saved. Never two at a time, never for what was refused, for three seconds at most, and the film takes the place of the still only when it is loaded and decoded. 17 of the 98 stay still: nine things nobody logs, and eight foods whose film jumps at its end, which move as soon as they are drawn anew. One is drawn anew by one command and no code. The first load grew by 6 kB to 1,346. How smooth the films are on a phone nobody has seen yet.

## Done when

Every task is ticked, the whole check and every test pass, and what the drawn pages show is the same as before but for the waiting screens.
