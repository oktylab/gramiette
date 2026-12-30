# Ways and maps

## How the line of a way is read

**Source:** `src/rules/activity/`, `src/config/smooth.ts`

All seconds of a way are read together: whether somebody stood, then where they were and how far the signal had drifted,
then on which street. The numbers were chosen on walks whose true way was measured to a few centimetres (Nantes and Hong
Kong) and on made-up ones. All of them are ours.

| Number | What it is |
| --- | --- |
| `SMOOTH.turn`, `SMOOTH.turnPerSpeed` | m/s² with which somebody changes how they move, and what their speed adds, squared: a corner is taken at v²/r |
| `SMOOTH.shake` | metres by which a place shakes from one second to the next |
| `SMOOTH.drift`, `SMOOTH.driftLeast`, `SMOOTH.driftMost`, `SMOOTH.driftFor` | the drift as a share of what the phone says it may be off, its limits in metres, and the seconds it lasts |
| `SMOOTH.odd` | deviations a place may be off the line until it is believed less |
| `SMOOTH.lostAfter`, `SMOOTH.lostSpeed` | seconds without a place until nothing is known of how somebody moved meanwhile, and the m/s they may have gone then |
| `ON_STREET.every` | metres of the way between two places that are held against the streets |
| `ON_STREET.reach`, `ON_STREET.reachPerDrift`, `ON_STREET.reachMost` | metres around a place in which streets are looked for, more for one that drifts, and at most |
| `ON_STREET.free`, `ON_STREET.leave`, `ON_STREET.enter` | what it costs to be on no street, to leave one and to come to one |
| `ON_STREET.detour` | metres by which the way along the streets may differ from the one the phone tells |
| `ON_STREET.map`, `ON_STREET.mapPath` | metres the map may be off, and off the middle of a path |
| `ON_STREET.side`, `ON_STREET.sidePath`, `ON_STREET.sideFor` | how far from the middle people walk, as a share of half the width, on a street and on a path, and the seconds they keep to a side |
| `HALF_WIDTH` | half the width of a street in metres, by its kind; a path is `other` |
| `STANDING.feltSpread`, `STANDING.feltMost` | m/s that are still felt while standing, and how much one second of it can say; a satellite feels how fast the phone goes much better than where it is |
| `STANDING.placesSpread`, `STANDING.placesSpreadAlone`, `STANDING.placesMost`, `STANDING.over` | the same for how fast the places go on, where the phone says how fast it goes and where it does not, over so many seconds |
| `STANDING.walks`, `STANDING.walksSpread` | m/s of a walk, the middle and the spread |
| `STANDING.change` | how much it takes until somebody has stopped or gone on |
| `DRAWN.hold`, `DRAWN.back` | seconds after which what is drawn stays as it is, and seconds that are looked back at for the newest ones |
| `DRAWN.blend` | what is left after a second of the step between what is drawn and what is known better now |

## How the height is read

**Source:** `src/rules/activity/height/`, `src/config/height.ts`

The pressure of the air drifts with the weather, satellites wander for minutes, and a map is as good as its survey. The
numbers were chosen on walks with a known height (Nantes, Hong Kong), judged on others, and are ours.

| Number | What it is |
| --- | --- |
| `HEIGHT.metres`, `HEIGHT.seconds` | what is read as one: the middle of what was said in it, so that one odd number says nothing |
| `HEIGHT.steepLeast`, `HEIGHT.steepMost`, `HEIGHT.steep`, `HEIGHT.steepFor` | how steep a way is as a share, its limits, what it is when it cannot be told, and the metres over which it changes |
| `HEIGHT.read` | the two lengths in metres over which a way is read for that |
| `HEIGHT.perSecond`, `HEIGHT.perMetre` | metres somebody rises besides, with the root of a second as in a lift, and of a metre as on stairs |
| `HEIGHT.overBreak` | metres somebody may be higher or lower after a break |
| `HEIGHT.odd`, `HEIGHT.believedAfter` | deviations a number may be off until it is doubted, and how many doubted ones in a row are believed after all |
| `BY_AIR.shakes`, `BY_AIR.drifts` | metres by which the pressure shakes, and drifts with the root of a second |
| `BY_SATELLITES.shakes`, `BY_SATELLITES.perMetreOff` | metres by which a height from satellites shakes, more the less sure its place is |
| `BY_SATELLITES.wandersLeast`, `BY_SATELLITES.wandersMost`, `BY_SATELLITES.wanders`, `BY_SATELLITES.wandersFor` | how far it wanders, between these, and for how many seconds |
| `BY_SATELLITES.level` | metres by which all of it may be off |
| `BY_MAP.shakes`, `BY_MAP.offFor` | metres by which a map shakes, and over how many metres of the way it is wrong in the same direction |
| `BY_MAP.over` | metres of the way over which its rises are held against those of the others |
| `BY_MAP.offLeast`, `BY_MAP.offMost`, `BY_MAP.offAlone` | the least and the most it is taken to be off, and how much with nothing to hold it against |

## What is told about a way

**Source:** `src/config/activity.ts`

Every number here is ours, but for the one with a name behind it.

| Number | What it is |
| --- | --- |
| `ACTIVITY_LIMITS.seconds`, `ACTIVITY_LIMITS.places` | a week, which is a forgotten clock and no activity, and a place a second for two days |
| `ACTIVITY_LIMITS.distanceM`, `ACTIVITY_LIMITS.climbM`, `ACTIVITY_LIMITS.corrections` | more of it is a broken file |
| `TRACK.worstAccuracy` | metres; a place that may be further off says nothing |
| `TRACK.leastStep` | metres between two places that are kept of the line |
| `TRACK.settles`, `TRACK.settledWithin`, `TRACK.settled` | seconds at a start in which places may still be finding themselves; those off by so many times the best are left out, unless they are off by no more than so many metres |
| `TRACK.standsAfter` | seconds a step may take; the rest of a longer one is standing still |
| `TRACK.believedAfter` | places in a row that seem impossible, but not from one another, until the ones before them were the wrong ones |
| `TRACK.climbBand` | metres of height that count as a climb: less may be what the height is off by |
| `TRACK.outlinePoints` | points of the small drawing |
| `LIVE.speedOver`, `LIVE.placesOver` | seconds the speed of now is read over, and the places on each side where the phone does not say how fast it is |
| `LIVE.kindOver` | seconds that tell what somebody does now: a rider who waits at a light still rides |
| `LIVE.lostAfter` | seconds without a place, which comes every second, until the signal is gone |
| `LIVE.barSeconds`, `LIVE.bars`, `LIVE.barStill`, `LIVE.barFull` | the strip of the last minutes: seconds of a bar, how many there are, and the km/h that stand still and that fill it |
| `PARTS.stopFrom` | seconds somebody stands until it is a stop: a kerb or a door is none |
| `PARTS.vagueFrom` | places in a row that are not believed until it is a part of its own |
| `PARTS.movesFrom` | m/s felt by the satellites from which somebody moved whose places were not believed |
| `PARTS.sameStop` | metres and seconds of a step between two stops that is still the wandering of one |
| `ADDED.seconds`, `ADDED.places` | a part the phone never recorded: how long it is at first, and by how many places it can be shaped |
| `FASTEST_KMH.slow`, `FASTEST_KMH.foot`, `FASTEST_KMH.bike` | a faster step is a jump of the signal or somebody was driven; `slow` is for who never got faster than people walk, because the wandering is as large for them and easier to see |
| `BY_SPEED.over` | seconds on the move that are read together: long enough for the signal, short enough for a red light |
| `BY_SPEED.walksBelow` | km/h where people no longer walk by themselves, about 2 m/s (rotstein2005) |
| `BY_SPEED.quickest` | share of the minutes that is quicker than the one that tells how fast somebody gets: one alone may be a jump |
| `BY_SPEED.ridesFrom` | km/h between runners, 10 with a spread of 1.3, and riders in a town, 17 with a spread of 3.2 |
| `BY_SPEED.outruns` | km/h that nobody on foot reaches in their quickest minutes, but a rider does who took most of them to get up a hill |
| `BY_SPEED.drivenFrom` | km/h that nobody keeps up by themselves for a minute on the level |
| `STRETCH_M` | metres read together for their speed and slope: over one step the noise of both is larger than they are |

## The map

**Source:** `src/config/map.ts`, `src/config/mapFine.ts`, `src/config/offlineMap.ts`

- The map of the whole world is there down to zoom 9, so that a place can be found, and about 60 MB of what was seen of it
  stay on the phone. Closer, only what was downloaded is drawn.
- Both services ask to be named in the corner of the map for five seconds at least; then the page of the licences does it.
- OpenFreeMap allows 50 MB, 3,000 tiles and 4 at once for each download a person starts, so a very dense city ends a little
  earlier at its edge.
- The size told before a download is worked out from a few tiles. The factors were measured on 2026-12-29 in Lisbon, Paris,
  Algiers, Lagos and a village.
- Of a tile only the layers that are drawn are kept. Shops, house numbers and borders are two thirds of one in Paris.
- The greys are those of the app, with a breath of green and of blue, so that the way has all the colour. From its start to
  its finish it also stands out more and more, for eyes that see fewer colours. Yellow is only for a stop.
- Each house has a colour of its own and its neighbours another, all equally bright. Dark clay needs a stronger sun,
  brighter edges and a darker foot than pale clay, and a hill is raised because it looks flat from above without it.
- What can be tuned on the map is one line of a table, and its first value is the map as it is drawn for everybody. One sun
  lights the hills and the houses, and stays where it is when the map is turned.

## Rules

### 1. A place is never changed

**Do:** Keep every place as the phone reported it, write what a person says as a correction beside it, and work the line, the distance and the climb out of both.
**Why:** What was thrown away with the recording cannot be read better later, and after two edits of a finished line nobody could say what was recorded.

### 2. A change of the line is measured on ways whose truth is known

**Do:** Choose a number on some ways with a measured truth and judge it on others that it was not chosen on, on foot and by bike, in a town and in hills.
**Why:** Taking the mean of three heights looked right on one hill and was worse everywhere else, because the roofs in a map are up to 20 m high.

### 3. Live, replayed and saved are one calculation

**Do:** Let a way that is going, one that is played again and one that is over go through the same functions, with only the second they are read up to between them.
**Why:** With code of its own for each, a walk ended with another distance than the one it had shown a second before.

### 4. The phone counts by the same equations

**Do:** Change the Java that counts for the notice in the same edit as the rule it repeats, and hold both to the same cases.
**Why:** The page sleeps while the screen is off, so the notice counts by itself, and somebody who opens the app sees both numbers one after the other.
