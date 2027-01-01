# Ways and maps

## How a way is read

**Source:** `src/shared/calculations/activity/`

One function, `src/shared/calculations/activity/engine/activityEngine.ts`, is given everything that was heard at once, as the objects Android gave (`Fixes.heard`): the places, the compass and the pressure, each list with its own moments and none of them averaged or laid onto another. It decides everything: how far off each place really is, whether somebody stood, where they were, on which street and how high, and what of it is only an estimate. No other code leaves a place out or believes one more than another.

It is one line of steps: `placeTrusts` says how far off each place is, `unbrokenPieces` cuts where the signal jumped, `standing` tells who stood, `worked` solves the line, pulls it to the streets and solves it again, `drawn` picks the steps, and `heightsAlong` adds the heights. The line and the heights are solved by the same equations (`src/shared/calculations/activity/equations/followed.ts`), to which each source says what it heard, how far off that may be, and how its own error lasts (`src/shared/calculations/activity/sources/`). The places of satellites and of networks, the speed and the direction that satellites feel, the compass, a place put by hand, standing still and the streets are sources of the line; the pressure, the satellites and the map are those of the heights.

A new sensor is a list in the recording, one class in `src/shared/calculations/activity/sources/` and one line in the list of sources of `src/shared/calculations/activity/engine/worked.ts` or `src/shared/calculations/activity/height/heights.ts`, and a new unknown where it errs in its own way. Nothing else knows of it. The steps are recorded as the two lists Android has for them, `stepDetector`, an event for each step, and `stepCounter`, the count since the phone was started. Their chart shows both, as `activityStepsHeard` adds them up, and no equation reads them yet. When somebody sets off, the counter goes up by several steps at once together with the first event, so only the counter has those; what it says is counted from its first reading after Start and after each Resume. An old walk that was saved in columns is read by the same two functions as the lists (`headingsFelt`, `pressuresFelt`).

The compass says where the phone points and not where somebody goes, so the angle between the two is an unknown of its own that the equations work out and let drift. That angle can only be read where the way is surely known, so the compass says nothing before the first good place. It helps where satellites get rough between good ones: on two measured walks made 60 m rough every other three minutes, the line came from 10.8 to 9.2 m off. Where they are good it changes nothing, and beside networks next to nothing.

The speed that satellites feel is wrong by a share that stays the same for the whole way, so that share is an unknown too. On the walks measured in the streets of Nantes the phones said 0.83 of the real speed, and where that was taken for a shake of each second the dot fell behind the places, second by second, in the direction somebody went. The places of the way itself tell the share, so in the first minutes it is not known well, and some metres of the lag stay. Trusting that speed less in every second pulled the dot closer still, but made the line and the speeds of the measured walks worse.

Three say how high somebody was, each wrong in its own way. The pressure of the air tells a flight of stairs but drifts with the weather, satellites wander by some metres for minutes, and the map never drifts but may have the roofs of a city in it and knows no bridge. Whoever is missing says nothing, and how far each can be trusted is read from the way itself. While somebody goes, the last two minutes are worked out again each second, and Finish reads the whole way once more.

The numbers were chosen on walks whose true way is known to a few centimetres (Nantes and Hong Kong) and on made-up ones, and judged on others.

Open: where satellites and map contradict each other by much, the climb comes out below both of them, and short steep rises count too little. Over ten ways whose map heights were filled in later it was a seventh below the ground of the map. No walk in the hills with a measured height is at hand, and a pressure that was worked out and not felt by a sensor proves nothing about it: look at how it goes with the weather before judging by it.

## The file of a way

**Source:** `src/shared/calculations/activity/file/`, `src/frontend/utils/export/exportGpx.ts`, `src/frontend/features/you/utils/import/youGpxRoutes.ts`

A GPX file says everything twice, each time in one form. The fields of GPX 1.1 hold the line the app shows, one `trkseg` for each part without a break, so that any program draws the same way; a field the phone said nothing about is left out. The element `activity` in the extensions of the track holds the activity as the JSON export has it, every reading of its recording included.

Import takes the first of three that can be read: the whole activity, which comes back as it was; its recording, from which the way is worked out anew, without the readings that do not fit; the places any program knows. What the file leaves out is taken from the next one.

A new source of a recording is a name in `RECORDING_SOURCES` and a shape in `RecordingReadings`; both files and the import then have it without a change.

Left out of the file on purpose: who made it (`author`), as somebody sends a walk on without thinking of the name in it.

## Numbers

**Source:** `src/shared/config/activity/`

All of them are ours, but for the one with a study behind it.

| Number | What it is, with its unit |
| --- | --- |
| `SMOOTH.turn`, `SMOOTH.turnPerSpeed` | m/s² with which somebody changes how they move, and what their speed adds, squared: a corner is taken at v²/r |
| `SMOOTH.shake` | metres by which a place shakes from one second to the next |
| `SMOOTH.drift`, `SMOOTH.driftLeast`, `SMOOTH.driftMost`, `SMOOTH.driftFor` | the drift as a share of what the phone says it may be off, its limits in metres, and the seconds it lasts |
| `SMOOTH.odd` | deviations a place may be off the line until it is believed less |
| `SMOOTH.lostAfter`, `SMOOTH.lostSpeed` | seconds without a place until nothing is known of how somebody moved meanwhile, and the m/s they may have gone then |
| `SMOOTH.startsWithin`, `SMOOTH.startsAt` | metres a line may be off its first place, and m/s somebody may already go there |
| `SMOOTH.pace`, `SMOOTH.turnsFrom` | m/s by which the speed that satellites feel is off, and m/s from which somebody goes in a direction at all |
| `SMOOTH.slow` | the share by which that speed is usually too low or too high, the same for a whole way |
| `SMOOTH.bearingUsual`, `SMOOTH.bearingLeast`, `SMOOTH.bearingMost` | degrees the direction of a satellite is off where the phone does not say it, and the least and the most it is taken to be off, in radians |
| `SMOOTH.stands`, `SMOOTH.fixed` | m/s somebody who stands may still go, and metres a place put by hand may be off |
| `SMOOTH.tiny` | the least a doubt is divided by |
| `COMPASS.shakes`, `COMPASS.drifts`, `COMPASS.any` | radians: what one direction may be off, what the angle between the phone and the way drifts with the root of a second, as a phone is turned in the hand, and how far off it may be before anything is known |
| `LINE_UNKNOWNS`, `HEIGHT_UNKNOWNS` | what the equations solve for; one that no source speaks of takes no part |
| `SATELLITES_OFF.every`, `SATELLITES_OFF.over`, `SATELLITES_OFF.around` | seconds between two looks at whether satellites wander more than they say, seconds before and after each that are held against it, and seconds on each side that are read together |
| `SATELLITES_OFF.middleToSpread` | what makes a spread of the middle distance of a place from the line between the two, less what the phone felt itself go |
| `ON_STREET.every` | metres of the way between two places that are held against the streets |
| `ON_STREET.reach`, `ON_STREET.reachPerDrift`, `ON_STREET.reachMost` | metres around a place in which streets are looked for, more for one that drifts, and at most |
| `ON_STREET.free`, `ON_STREET.leave`, `ON_STREET.enter` | what it costs to be on no street, to leave one and to come to one |
| `ON_STREET.detour`, `ON_STREET.detourFree` | metres by which the way along the streets may differ from the one the phone tells, and how many of them cost nothing |
| `ON_STREET.longer`, `ON_STREET.longerM` | how many times longer the way along the streets may be, and metres on top, until it was another way |
| `ON_STREET.beyond`, `ON_STREET.stop` | how many drifts beside a street are free and how fast more of it costs; while standing the metres that are free, how fast more costs, and the most |
| `ON_STREET.roomUsual` | metres of doubt over which coming to a street costs more |
| `ON_STREET.guesses`, `ON_STREET.sameM` | streets that are tried for a place, and metres within which two are one |
| `ON_STREET.sureLeast` | how sure a street is at least to pull the line |
| `ON_STREET.around`, `ON_STREET.nearM` | places on each side whose street is tried for one that has none, and metres it may be away |
| `ON_STREET.map`, `ON_STREET.mapPath` | metres the map may be off, and off the middle of a path |
| `ON_STREET.side`, `ON_STREET.sidePath`, `ON_STREET.sideFor` | how far from the middle people walk, as a share of half the width, on a street and on a path, and the seconds they keep to a side |
| `HALF_WIDTH` | half the width of a street in metres, by its kind; a path is `other` |
| `NET.cellM`, `NET.stepM` | metres of a square of the net in which streets are looked up, and between two points of a street that are looked up to find its squares |
| `NET.farM`, `NET.perDegree` | metres along the streets after which a way is no longer looked for, and parts of a degree in which two ends are the same corner |
| `STANDING.feltSpread`, `STANDING.feltMost` | m/s that are still felt while standing, and how much one second of it can say; a satellite feels how fast the phone goes much better than where it is |
| `STANDING.placesSpread`, `STANDING.placesSpreadAlone`, `STANDING.placesMost`, `STANDING.over` | the same for how fast the places go on, where the phone says how fast it goes and where it does not, over so many seconds |
| `STANDING.walks`, `STANDING.walksSpread`, `STANDING.change` | m/s of a walk, the middle and the spread, and how much it takes until somebody has stopped or gone on |
| `STANDING.leftMost` | metres from where somebody stood that are always a way, whatever the signal says of itself. Nearer, they went only when they are farther away than the place may be off, and than `TRACK.leastStep`; else the signal shook and they still stand. It is less than people walk in `DRAWN.hold`, after which a line stays |
| `DRAWN.hold`, `DRAWN.back`, `DRAWN.blend` | seconds after which what is drawn stays, seconds that are looked back at, and what is left after a second of the step between what is drawn and what is known better now |
| `HEIGHT.metres`, `HEIGHT.seconds` | what is read as one: the middle of what was said in it, so that one odd number says nothing |
| `HEIGHT.steepLeast`, `HEIGHT.steepMost`, `HEIGHT.steep`, `HEIGHT.steepFor`, `HEIGHT.read` | how steep a way is as a share, its limits, what it is when it cannot be told, the metres over which it changes, and the two lengths in metres over which it is read |
| `HEIGHT.perSecond`, `HEIGHT.perMetre` | metres somebody rises besides, with the root of a second as in a lift, and of a metre as on stairs |
| `HEIGHT.overBreak` | metres somebody may be higher or lower after a break, which is no climb |
| `HEIGHT.middleToSpread` | times the middle of how far numbers are off, which is their spread |
| `HEIGHT.odd`, `HEIGHT.believedAfter` | deviations a number may be off until it is doubted, and how many doubted ones in a row are believed after all, for that is a lift or stairs |
| `BY_AIR.shakes`, `BY_AIR.drifts` | metres by which the pressure shakes, and drifts with the root of a second |
| `BY_AIR.seaLevel`, `BY_AIR.any` | hPa at the sea on an ordinary day, and metres the pressure may be off before the first height |
| `BY_SATELLITES.shakes`, `BY_SATELLITES.perMetreOff` | metres by which a height from satellites shakes, more the less sure its place is |
| `BY_SATELLITES.wandersLeast`, `BY_SATELLITES.wandersMost`, `BY_SATELLITES.wanders`, `BY_SATELLITES.wandersFor`, `BY_SATELLITES.level` | metres it wanders, between these, for how many seconds, and metres by which all of it may be off. The most is a choice that no measured walk has settled: with 12 a hill of 40 m passed for wandering on a phone without a sensor for pressure, and the lower it is, the more of the wandering passes for climbs |
| `BY_MAP.shakes`, `BY_MAP.offFor` | metres by which a map shakes, and over how many metres of the way it is wrong in the same direction |
| `BY_MAP.over`, `BY_MAP.offLeast`, `BY_MAP.offMost`, `BY_MAP.offAlone` | metres of the way over which its rises are held against those of the others, the least and the most it is taken to be off, and how much with nothing to hold it against |
| `ACTIVITY_LIMITS` | a week, which is a forgotten clock and no activity, a place a second for two days, and metres and corrections above which it is a broken file |
| `RECORDING.beforeStart` | seconds before the tap on Start or Resume from which a place still counts as the first one; ours |
| `RECORDING.seaWithin` | places after which a phone that never said how far the sea is from the egg is taken at its own height; ours |
| `TRACK.worstAccuracy`, `TRACK.leastStep`, `TRACK.sameM` | metres: a place that may be further off is an estimate, between two places that are kept of the line, and of a step under which nobody has moved |
| `TRACK.standsAfter` | seconds a step may take; the rest of a longer one is standing still |
| `TRACK.believedAfter` | places in a row that seem impossible, but not from one another, until the ones before them were the wrong ones |
| `TRACK.heardWithin` | seconds from the tap on Start in which the first place comes as a rule; when it comes later, the wait is a part of the way |
| `TRACK.climbBand`, `TRACK.stretchM` | metres of height that count as a climb, as less may be what the height is off by, and metres read together for their speed and slope, as over one step the noise is larger than they are |
| `TRACK.outlinePoints` | points of the small drawing |
| `LIVE.speedOver`, `LIVE.placesOver` | seconds the speed of now is read over, and the places on each side where the phone does not say how fast it is |
| `LIVE.kindOver`, `LIVE.lostAfter` | seconds that tell what somebody does now, as a rider who waits at a light still rides, and seconds without a place until the signal is gone |
| `LIVE.roughLostAfter` | the same after a rough place, as those of masts and wireless networks come every 5 to 10 seconds |
| `LIVE.shownAfter` | seconds an estimate has to hold before its metres are shown, as a decision that turns moved the distance by more than 150 m |
| `ROUGH.every` | seconds between two places of a network as a rule; what one place says counts for no longer, and a satellite that near says how far off a network is |
| `ROUGH.sameSpot` | metres under which a network said the same spot again and nothing new |
| `ROUGH.middleToSpread` | what makes a spread of the middle distance of network places from the line between their neighbours |
| `ROUGH.anew` | share of the error of a network place that is new each time; the rest stays for a while |
| `ROUGH.sure` | the most one place may say for standing or walking |
| `ROUGH.felt` | m/s by which the speed of rough satellites is off |
| `ROUGH.overLeast`, `ROUGH.overMost` | seconds before and after a place that are read to tell standing from walking, longer the rougher the places are; what is estimated stays open for the longer one while somebody goes, where a good line stays after `DRAWN.hold` |
| `LIVE.barStill`, `LIVE.barFull` | the bars of the route: the km/h that stand still and that fill a bar |
| `PARTS.stopFrom`, `PARTS.sameStop` | seconds somebody stands until it is a stop, as a kerb or a door is none, also where the places were rough while they stood, as only a way somebody went is a guess, and metres and seconds of a step between two stops that is still the wandering of one |
| `PARTS.vagueFrom`, `PARTS.movesFrom` | places in a row that are not believed until it is a part of its own, and m/s felt by the satellites from which somebody moved in it |
| `ADDED` | a part the phone never recorded: how many seconds it is at first, and by how many places it can be shaped |
| `FASTEST_KMH` | a faster step is a jump of the signal or somebody was driven; `slow` is for who never got faster than people walk, as the wandering is as large for them and easier to see |
| `BY_SPEED.over`, `BY_SPEED.quickest` | seconds on the move that are read together, long enough for the signal and short enough for a red light, and the share of the minutes that is quicker than the one that tells how fast somebody gets, as one alone may be a jump |
| `BY_SPEED.walksBelow` | km/h where people no longer walk by themselves, about 2 m/s (rotstein2005) |
| `BY_SPEED.ridesFrom` | km/h between runners, 10 with a spread of 1.3, and riders in a town, 17 with a spread of 3.2 |
| `BY_SPEED.outruns`, `BY_SPEED.drivenFrom` | km/h that nobody on foot reaches in their quickest minutes, but a rider does who took most of them to get up a hill, and km/h that nobody keeps up by themselves for a minute on the level |

## The map

**Source:** `src/frontend/config/map/`, `src/frontend/services/map/`

- The whole world is there down to zoom 9, so that a place can be found, and about 60 MB of what was seen of it stay on the phone. Closer, only what was downloaded is drawn (`docs/decisions/0010-the-map-of-a-place-is-downloaded.md`).
- OpenFreeMap allows 50 MB, 3,000 tiles and 4 at once for each download a person starts, so a very dense city ends a little earlier at its edge. Both services ask to be named in the corner of the map for five seconds at least; then the page of the licences does it.
- The size told before a download is worked out from a few tiles, with factors measured on 2026-12-29 in Lisbon, Paris, Algiers, Lagos and a village.
- Of a tile only the layers that are drawn are kept: shops, house numbers and borders are two thirds of one in Paris.
- The ground has the greys of the app with a breath of green and of blue, so that the way has all the colour. It stands out more and more from its start to its finish, for eyes that see fewer colours. Yellow is only for a stop.
- Each house has another colour than its neighbours, all equally bright, as one grey made a dense quarter one lump. A hill is raised, because it looks flat from above without it.
- While a recording goes, the dot is found only when the card says so: how far off it is comes from the recording (`unsure.acc`), and is null when nobody hears a place. Before a start a place is old after `RECORDER.oldAfterMs`, the same 15 seconds up to which the phone takes one into a recording.
- A place that is downloaded gives saved ways the heights of the map they lacked, and their climb is worked out again, one way after the other with a rest after each. What the phone recorded and what a person put right stay as they are. Which pieces of the map a way still lacks is kept with it, so that it is read again only when one of them has come.

## Rules

### 1. What the phone said is never changed

**Do:** Keep every reading as Android gives it, under its own names and in a list for each source, write what a person says as a correction beside it, and work the line, the distance, the climb and the moments out of both. Save that result, and nothing of the map.
**Why:** What was thrown away with the recording cannot be read better later, and after two edits of a finished line nobody could say what was recorded. A copy of the map in each walk was a second truth that got old; the saved result stays when the map is deleted.

### 2. A change of the line is measured on ways whose truth is known

**Do:** Choose a number on some ways with a measured truth and judge it on others that it was not chosen on, on foot and by bike, in a town and in hills, the way as it goes and the finished one each for itself.
**Why:** Taking the mean of three heights looked right on one hill and was worse everywhere else, because the roofs in a map are up to 20 m high.

### 3. A street pulls only as much as it is sure

**Do:** Let "on no street" be one of the answers, and follow the signal where it clearly leaves the road.
**Why:** An earlier version kept the line on a road the walker had left and drew a spike.

### 4. Live, replayed and saved are one calculation

**Do:** Let a way that is going, one that is played again and one that is over go through the same functions, with only the second they are read up to between them, and change the Java that counts for the notice in the same edit, held to the same cases. The technical view is one component for a way that is going and one that is over, with one clock for now, looking back and playing; only a way that is over can be played. What says places is one entry in `src/frontend/config/recorder/recorderSensors.ts`, with its name, its colour and how long a place of it counts, and has its circle and its chart from that. Any other sensor is its readings in `activitySensed` and one entry in `src/frontend/features/activity/config/activityCharts.ts`; neither the map nor the charts know it.
**Why:** With code of its own for each, a walk ended with another distance than the one it had shown a second before; and the page sleeps while the screen is off, so the notice counts by itself and somebody sees both numbers one after the other.

### 5. The map is loaded when it is needed

**Do:** Reach `src/frontend/services/map/` from a screen only through `import()`, and ask it for the one map that is kept instead of making another.
**Why:** The library is larger than all screens together, and one ordinary import loads it before Today is drawn, which happened without anybody seeing it; a new map takes seconds and a context of the graphics chip, of which a phone gives only a few.

### 6. A screen says what to show and not how

**Do:** Describe the way, the marks, the look and what may be touched in the view of the map (`src/frontend/schemas/map/`), let one class for each layer add, change and remove its own drawing, and put a shape, a colour or a length that needs no map into `src/frontend/utils/map/`, with a test.
**Why:** The same view is drawn live, saved, replayed and while it is edited, the look is changed one layer at a time, and no test opens the map.

### 7. The houses are ours, and shade only their foot

**Do:** Draw the houses in our own layer, in finer grades the nearer they are, with a soft dark band where the wall meets the ground and no shadow thrown.
**Why:** The houses of MapLibre have hard edges and one flat colour for each wall, so they look put onto the map; a picture of the light had a point for every two metres, so its shadows were blots from near, and shadows worked out for each picture would cost a phone its battery.

### 8. The map library stays at one version

**Do:** Keep `maplibre-gl` at an exact version, give each part of it that it does not document and we use a check in `tests/frontend/services/map/canvas/MapWay.library.test.ts`, and after an update look on a phone at a hill, at houses from near and at a page over the map.
**Why:** Our files reach into it, for sharper ground, for the foot of the houses, to let it rest and to let go of the ground after a loss, and an update may rename any of that without a word: the map would only look worse or empty the battery.

### 9. What is known of a moment stands in the charts

**Do:** Let the dot on the map show where, and the charts of the technical view what was known then; play, pause and the paces are one row under them. The card has the bars of the route and the numbers, the same while a way is recorded and afterwards. While a way is played again, what is still ahead lies grey under it: it begins at the dot, which is where the app knew somebody to be at that second, and is the finished line from `MAP_LINE.joinsWithinM` on. Every other chart is in the technical view: one sheet to scroll, each chart with its name on the left and its value on the right, and no other words. GPS, network, compass, pressure and steps show only what the phone said: for a place, how far off the phone says it may be, and for steps how many the phone told of in the ten seconds around each bar, strong up to those it told one by one and light up to what its counter added, with the whole count as the value. While a way is recorded there is a chart for each sensor the phone has, from the first second, dimmed until it says something; a sensor the phone lacks has none, and afterwards only what said something is there. Route, speed and height show what the app worked out, with the readings of the phone as grey dots in speed and height. What is not there yet is drawn dimmed, beside what is known and never joined to it, and does not move while the chart grows. A sensor that fell silent says how long ago it was heard, in the place of its value.
**Why:** A replay with a screen of its own showed the same walk a second time, in other places and other words, and each new sensor would have had to be drawn in both. A reading measured against our line says as much about the line as about the sensor, and the line is itself worked out from the readings.

### 10. What lies over the map belongs to the card

**Do:** Put a button, a scale or a line of words at the foot of the map into the slot on the upper edge of the card (`ActivityFloorSlot`), and give a sheet over the map `isBeside`: `ActivityFloor` then takes the edge of the card to the edge of the sheet and back, on the spring and under the finger that move the sheet.
**Why:** The row, the card and the sheet each moved by a clock of their own. When a sheet opened, the button, the scale and the credits hung as much as 397 px away from its edge, or lay under it.

### 11. Only the screen of now turns on GPS and the compass

**Do:** Call `recorderWhereabouts.watch` only from the screen that shows where somebody is now, and let everything else listen with `subscribe`. A recording has its own places and compass and goes on whatever is open. It starts once location and steps are both allowed; a phone without a sensor for steps is asked for location alone.
**Why:** An old walk kept GPS and the compass on for nothing, and a screen that turned them off could have taken them from a recording.

### 12. The map is one view before, during and after

**Do:** Draw around the person only what each sensor said last, one circle as large as the phone says it may be off, in the colour of that sensor: before Start, while recording, with the technical view open or not, and at a moment of a saved way. Purple circles lie only on a stretch of the line that somebody went and the app had to guess, and end where the circles around the person begin.
**Why:** The map before Start and the one of a recording were drawn by code of their own, and the same signal looked like two things: circles of each source before, one purple cloud after. Nobody could tell what the phone had said from what the app made of it.
