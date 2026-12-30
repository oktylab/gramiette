# Checking the running app

## Never write a script for it

**Source:** the session logs of this project, counted on 2026-12-30, and `.claude/hooks/browser_script.py`.

Agents wrote a script that drives a browser about 400 times here, under 191 names, to answer a handful of questions: does
it open, does it move, how fast, how does it look. Each new one guessed again what to tap and what the app holds, and the
owner waited through every wrong guess. One tool answers them all. A hook refuses to write or run another script and
shows this page instead.

`python3 .claude/hooks/test_browser_script.py` tries the hook, after any change to it.

## The one tool

**Source:** `tooling/look/drive.mjs`, `tooling/look/Finger.mjs`, `tooling/look/SampleApp.mjs`.

`npm run build`, then the steps in one line:

`node tooling/look/drive.mjs <folder> tap:=Activity shot:before pull:0,200:.act-grab where:.act-panel shot:after`

| Question | Steps |
| --- | --- |
| what can be tapped here | `list` |
| does it work with a finger | `tap:=Start`, `pull:0,200:.act-grab`, `pinch:200,220,260,120`, `walk:20` |
| how does it look | `shot:name` |
| what does somebody see who is quick | `start:` with an address, then `film:name` and the tap |
| does anything jump | `film:name`, right before the step that is filmed |
| how does it look with the owner's own data | `import:` with their export, which stays in `.build/`, then `tap:=Activity`, `tap:.act-row` and `tap:=Replay` to see a recorded way go again |
| what does it do when the phone turns | `face:90` while a live map is open |
| is it slow | `slow:5` first; every step says how long the screen stood still |
| does an update keep what somebody has | `OLDER=` the folder of an older app before the command, then `same restore: same` |
| where is it, what does it say | `where:.act-panel`, `read:.act-body` |

It starts with a month of sample data and the map of Lisbon (the first run of a day makes that and needs a network),
refuses an app that is older than the code, and stops at the first step that cannot be done, with a picture and a list of
what can be tapped. `node tooling/look/drive.mjs` alone lists all steps.
Other questions have a tool as well: pictures in every size, language and theme `tooling/look/shots.mjs`, page changes
`tooling/look/films.mjs`, grey shapes `tooling/look/waits.mjs`.

## What went wrong before

**Source:** the same logs. The numbers are messages found there, some of them more than once.

| What happened | How often | Why | What holds now |
| --- | --- | --- | --- |
| waited for an element that never came | 106 | the selector was a guess | the step fails at once and lists what is there |
| a picture was missing for the next command | 45 | the script had died before it, and the command went on | the run stops, and keeps a picture of that moment |
| a script or package was not found | 38 | mostly it stood in a temporary folder | the tool stands in the project |
| no app answered | 17 | the server was not up, or on another port | the tool starts its own |
| the tap could mean several buttons, or a hidden one | 8 | pages that wait stay in the document, with the same buttons | only what lies on top is touched |
| a result about an app of before | not counted | the build was forgotten after a change | the tool compares the build with `src/` |
| the first tap on Activity measured without a map | once | a new app knows no place, so it had no map to make ready | the sample app has its place and its map |
| pins counted where there were none | twice | the map was not far enough out, and nobody looked at the picture | rule 2 |
| a script said "ok" and the owner's phone did not | not counted | the check looked at a number and not at the screen | rule 2 |

## Rules

### 1. A missing step is added to the tool

**Do:** When no step answers the question, add one to `tooling/look/drive.mjs` that the next one can use as well, and a line about it in its usage.
**Why:** What is added stays tested; what is thrown away is guessed anew.

### 2. The picture before the number

**Do:** Take a `shot` where the measuring starts and look at it before believing what was counted or timed.
**Why:** Twice the pins were counted on a map that had none, and both runs said that all was well.

### 3. Twice wrong, then read

**Do:** When a run stopped twice, read the code of that screen before the next run, and change one thing at a time.
**Why:** Trying again with another guess is what turned a check of a minute into rounds of an hour.

### 4. One run answers all of it

**Do:** Write down the questions first and put their steps into one line, the page that was changed and the one that shares its code.
**Why:** Each run starts a browser and fills the app, and the owner waits for each of them.
