# The Android app

## What the phone gives

**Source:** `mobile/android/app/src/main/java/io/github/oktylab/gramiette/`

- **Every reading** is written as Android gives it, one line each, with Android's names. What is said below about smoothing and the height of the sea is worked out when the readings are read.
- **The height:** satellites count it from a smooth egg, which the sea is up to 100 m away from. The receiver says how far in its GGA lines, and after 20 places without one it never will.
- **The pressure of the air:** it is smoothed, as air trembles more than a phone moves up in a second. No place waits for it: the first ones may come without.
- **The time:** the clock of the satellites and that of the phone can be apart, so the age of a place counts and not its time.
- **The heading:** the top of a flat phone and the back of an upright one, added, so that nothing jumps while it is lifted.
- **The steps:** one sensor says when each step was, the other how many there were since the phone was started. Android may tell them some seconds late, so the last ones before Pause or Finish can be missing. Where the permission is given in the middle of a recording, they are written from then on.
- **What the page is told while a recording goes on:** all that was written, but for two: of the compass, which speaks a hundred times a second, the last turn of each second, and of the receiver only its GGA lines. `RecordingFile.read` picks them. The trials in a browser do not pass through it, so the tests of Java hold what it picks.
- **The place:** the receiver runs before Start is tapped, so that the first places are good ones. Satellites, masts and wireless networks are listened to all the time, and every place is written and drawn, with the source that gave it; those of networks count for the way only when the satellites have been silent for 10 seconds, and until then the page is told that they are beside the place of the person (`isBeside`).
- **The notice of a recording** counts the distance by itself and without the streets, the rough places too, and never goes back by more than a metre. Once the page wakes, its number takes that place, because it knows more.

## What Android demands

**Source:** `mobile/android/app/src/main/AndroidManifest.xml`, `mobile/android/app/src/main/java/io/github/oktylab/gramiette/`

| Android | So |
| --- | --- |
| 7 has no `java.time` and 8 no Health Connect, while Capacitor looks at every method of a plugin when the app starts | what needs either stands in `HealthStore` and `HealthDay`, which are not touched before Android 9 |
| Health Connect is an app up to 13 and a part of the phone from 14 | the manifest names it to be able to see it |
| up to 10 it calls `onStatusChanged`, `onProviderEnabled` and `onProviderDisabled` of a listener of places | every listener has them, also when they are empty |
| from 10 the step sensors say nothing, and no failure either, without the permission for physical activity | the map asks for it beside location, and a recording starts only with both |
| 12 grants the first of the two permissions for exact alarms by itself, newer ones the second | the manifest asks for each up to or from that version |
| 13 shows its own way home while nobody waits for Back | the page says whether Back has something to do, and lets go of it on the first page |
| a service that waits too long with its notice is ended | the notice is shown before anything that takes time |
| a service it ended is not started again, as it would get no places without the app on the screen | the page finds the activity paused, with every place that was written |
| a download may run six hours a day, and no service starts from behind another app | the page goes on with the map the next time, or while it is open |

- Capacitor answers `index.html` for every address without an ending. `AppWebViewClient` asks for the file of the page instead, by the same rules as `npm run serve`.
- Health Connect replaces a record when one with the same id and a later version comes, so the ids are made from the date. The food record is built by a call with 42 nutrients in the order of the alphabet, without names in Java: count a new one off in the documentation of Health Connect. An amount that is not known is null, and never 0.
- `App` gives back, at each start, the folder an automatic backup of a test version of 3.0.0 was allowed to write to. It can go once nobody comes from that version.
- One JDK builds everything, because Capacitor's modules are set down from 21 to 17.
- What Java decides by itself is tested in `mobile/android/app/src/test/`: run `./gradlew --offline :app:testDebugUnitTest` in `mobile/android/`, with JAVA_HOME and ANDROID_HOME as for the APK; it needs no phone.

## Rules

### 1. Java does what the page cannot

**Do:** Add Java only for what goes on while the page sleeps or what a web view has no door for, and let the page decide the rest.
**Why:** What stands in Java has to be written a second time for every other phone, and what calls Android runs in no test here.

### 2. Nothing written by the person is lost with the app

**Do:** Write each reading as it comes.
**Why:** Android ends an app at any moment, and what was only held until the end of a walk is gone with it.

### 3. Whatever keeps the phone awake ends by itself

**Do:** Take a wake lock for a few minutes and take it again with every place or percent.
**Why:** One that stays behind empties the battery, and nobody sees why.

### 4. Nothing is asked of a service of Google's

**Do:** Take places from the phone's own receiver and codes from the zxing-cpp inside the app.
**Why:** The app runs on phones without those services, and nothing about a person leaves the phone.

### 5. Nothing opens the app at any page

**Do:** Add an address to `keepPath` of `MainActivity` before the widget or a notice opens it.
**Why:** Any app may start this activity, so only these pages open from outside.

### 6. A colour of the launch screen is that of the page

**Do:** Change the colours in `mobile/android/app/src/main/res/values/` and `mobile/android/app/src/main/res/values-night/` together with the ground and ink of `src/frontend/styles/`.
**Why:** The launch screen, the first picture and the first page are read as one.

### 7. A sensor is heard through Senses

**Do:** Listen to a sensor, to places and to satellites with `Senses`, and give it the thread.
**Why:** What the phone said is then in the logs, without a line about logs in the feature.

### 8. A service is an AppService

**Do:** Extend `AppService` and call `super.onStartCommand`.
**Why:** Its start and its end are then in the logs, and an end nobody expected is what one looks for there.
