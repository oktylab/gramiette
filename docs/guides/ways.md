# Ways and maps

## How a way is read

**Source:** `src/shared/calculations/activity/`

All seconds of a way are read together: whether somebody stood, then where they were and how far the signal had drifted, then on which street; and three say how high they were, each wrong in its own way. The pressure of the air tells a flight of stairs but drifts with the weather, satellites wander by some metres for minutes, and the map never drifts but may have the roofs of a city in it and knows no bridge. Whoever is missing says nothing, and how far each can be trusted is read from the way itself. While somebody goes, the last two minutes are worked out again each second, and Finish reads the whole way once more.

The numbers were chosen on walks whose true way is known to a few centimetres (Nantes and Hong Kong) and on made-up ones, and judged on others.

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
| `SMOOTH.stands`, `SMOOTH.fixed` | m/s somebody who stands may still go, and metres a place put by hand may be off |
| `SMOOTH.tiny` | the least a doubt is divided by |
| `LINE_STATE`, `HEIGHT_STATE` | which row of the equations holds what |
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
| `BY_SATELLITES.wandersLeast`, `BY_SATELLITES.wandersMost`, `BY_SATELLITES.wanders`, `BY_SATELLITES.wandersFor`, `BY_SATELLITES.level` | metres it wanders, between these, for how many seconds, and metres by which all of it may be off |
| `BY_MAP.shakes`, `BY_MAP.offFor` | metres by which a map shakes, and over how many metres of the way it is wrong in the same direction |
| `BY_MAP.over`, `BY_MAP.offLeast`, `BY_MAP.offMost`, `BY_MAP.offAlone` | metres of the way over which its rises are held against those of the others, the least and the most it is taken to be off, and how much with nothing to hold it against |
| `ACTIVITY_LIMITS` | a week, which is a forgotten clock and no activity, a place a second for two days, and metres and corrections above which it is a broken file |
| `TRACK.worstAccuracy`, `TRACK.leastStep`, `TRACK.sameM` | metres: a place that may be further off says nothing, between two places that are kept of the line, and of a step under which nobody has moved |
| `TRACK.settles`, `TRACK.settledWithin`, `TRACK.settled` | seconds at a start in which places may still be finding themselves; those off by so many times the best are left out, unless they are off by no more than so many metres |
| `TRACK.standsAfter` | seconds a step may take; the rest of a longer one is standing still |
| `TRACK.believedAfter` | places in a row that seem impossible, but not from one another, until the ones before them were the wrong ones |
| `TRACK.climbBand`, `TRACK.stretchM` | metres of height that count as a climb, as less may be what the height is off by, and metres read together for their speed and slope, as over one step the noise is larger than they are |
| `TRACK.outlinePoints` | points of the small drawing |
| `LIVE.speedOver`, `LIVE.placesOver` | seconds the speed of now is read over, and the places on each side where the phone does not say how fast it is |
| `LIVE.kindOver`, `LIVE.lostAfter` | seconds that tell what somebody does now, as a rider who waits at a light still rides, and seconds without a place until the signal is gone |
| `LIVE.barSeconds`, `LIVE.bars`, `LIVE.barStill`, `LIVE.barFull` | the strip of the last minutes: seconds of a bar, how many there are, and the km/h that stand still and that fill it |
| `PARTS.stopFrom`, `PARTS.sameStop` | seconds somebody stands until it is a stop, as a kerb or a door is none, and metres and seconds of a step between two stops that is still the wandering of one |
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

## Rules

### 1. A place is never changed

**Do:** Keep every place as the phone reported it, write what a person says as a correction beside it, and work the line, the distance, the climb and the moments out of both; keep the streets and the ground beside a way with it.
**Why:** What was thrown away with the recording cannot be read better later, after two edits of a finished line nobody could say what was recorded, and the line has to come out the same when the map is deleted.

### 2. A change of the line is measured on ways whose truth is known

**Do:** Choose a number on some ways with a measured truth and judge it on others that it was not chosen on, on foot and by bike, in a town and in hills, the way as it goes and the finished one each for itself.
**Why:** Taking the mean of three heights looked right on one hill and was worse everywhere else, because the roofs in a map are up to 20 m high.

### 3. A street pulls only as much as it is sure

**Do:** Let "on no street" be one of the answers, and follow the signal where it clearly leaves the road.
**Why:** An earlier version kept the line on a road the walker had left and drew a spike.

### 4. Live, replayed and saved are one calculation

**Do:** Let a way that is going, one that is played again and one that is over go through the same functions, with only the second they are read up to between them, and change the Java that counts for the notice in the same edit, held to the same cases.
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
