# The Android app

## What this is

**Source:** `mobile/`

Capacitor shows the built pages in a web view. Java holds only what has to go on while the page sleeps, what it never
could do, and what has to be there before it was ever opened. Each plugin has one file of the page that speaks to it, and
the page decides what is done and when.

| Plugin | Asked by | Methods and what they answer |
| --- | --- | --- |
| `RecorderPlugin` | `src/page/recording/PhonePlaces.ts` | `allowed` and `ask`: yes, no or unasked; `watch` answers again and again until `unwatch`, first `{ isOff }`, then places and headings; `start`, `pause`, `resume`, `stop`; `read({ id, known })` gives the lines after the known ones, and the clock while this activity is recorded; `turnOn` and `openSettings` lead to the phone's own pages |
| `BackupPlugin` | `src/page/native/files/autoBackup.ts` | `pick`, `folder`, `forget` for the folder; `begin`, `append`, `finish` write a file, read it back and compare it; `prune({ keep })` deletes the oldest |
| `FilesPlugin` | `src/page/native/files/share.ts` | `begin`, `append`, `save` make a file and hand it to the share sheet; `text` does it with words |
| `HealthPlugin` | `src/page/native/health/health.ts`, `src/page/native/health/healthRead.ts` | `status` and `requestPermissions`; `saveDay` replaces what stood there for a day, `removeDay` takes it away; `readings` gives weights and body fat since a day; a refusal says unavailable, permission or failed |
| `ScanPlugin` | `src/page/native/sensors.ts` | `scan` gives a barcode or `wantsToType`; `photo` gives a JPEG; closed without either, the refusal has "cancel" in it; `showKeys` opens the keyboard |
| `TouchPlugin` | `src/page/native/device.ts`, `src/page/gestures/pages/systemBack.ts` | `feel` for the small shakes, `back({ inside })` says whether Back has something to do in the app |
| `WidgetPlugin` | `src/page/native/widget.ts` | `show` hands over the texts of the widget; `opened` tells once what a button of it asked for |
| `DownloadPlugin` | `src/page/atlas/offline/downloadNotice.ts` | `show`, `done`, `end` for the notice of a download, which the page itself does |

## Recording a way

**Source:** `mobile/android/app/src/main/java/io/github/oktylab/portion/RecorderService.java`, `mobile/android/app/src/main/java/io/github/oktylab/portion/RouteLog.java`

- `RecorderService` runs from the tap on Start to the end of the activity, with a notice that shows the distance and has Pause. Android does not start it again after it ended the app: without the app on the screen it would get no places. The page then finds the activity paused, with every place that was written.
- `RouteLog` writes each place at once, one a line, under a first line with the id of the activity: seconds, lat, lon, height, accuracy, pressure, break, speed, heading, and nothing between two commas for what is not known. A line of eight is from 2.0.2 or before, which kept no heading. The last line can be cut off.
- `RouteMeter`, `RouteAxis` and `RouteStanding` count the distance for the notice by the equations of `src/rules/activity/`, only forward and without the streets. The numbers come from the page in `RouteRules`. Once the page wakes its own number takes this place, because it knows more.
- `Whereabouts` gives the dot on an open map. It also has the receiver running before Start is tapped, so that a way does not begin with places that are far off. While the satellites say something, masts and wireless networks are not listened to.

| What the phone gives | How it is taken |
| --- | --- |
| a height | satellites count it from a smooth egg, which the sea is up to 100 m away from; the receiver says how far in its GGA lines, and after 20 places without one it never will |
| the pressure of the air | the first places wait up to 5 seconds for it, because places without one spoil the heights of all others; it is smoothed, as air trembles more than a phone moves up in a second |
| the time | the clock of the satellites and that of the phone can be apart, so the age of a place counts and not its time |
| where it points | the top of a flat phone and the back of an upright one, added, so that nothing jumps while it is lifted |

## What Android demands

**Source:** `mobile/android/app/src/main/AndroidManifest.xml`, `mobile/android/app/src/main/java/io/github/oktylab/portion/MainActivity.java`

| Android | So |
| --- | --- |
| 7 has no `java.time`, and Capacitor looks at every method of a plugin when the app starts | what needs it stands in `HealthStore` and `HealthDay`, which are not touched before Android 9 |
| Health Connect needs 9, is an app up to 13 and a part of the phone from 14 | `HealthPlugin` asks for the version before its library is loaded, and the manifest names it to be able to see it |
| up to 10 the phone calls `onStatusChanged`, `onProviderEnabled` and `onProviderDisabled` | every listener of places has them, also when they are empty |
| 12 grants the first of the two permissions for exact alarms by itself, newer ones the second | the manifest asks for each up to or from that version |
| 13 shows its own way home while nobody waits for Back | `back({ inside })` lets go of Back on the first page |
| a service that waits too long with its notice is ended | the notice is shown before anything that takes time |
| a download may run six hours a day | the page goes on with the map the next time |
| no service starts from behind another app | the refusal is answered, and the download goes on while the app is open |
| an update needs a higher number than the one on the phone | `versionCode` is made from the version in `package.json`; 1.0.0 is 3, because two test versions had 1 and 2 |

Capacitor answers `index.html` for every address without an ending. `AppWebViewClient` asks it for the file of the page
instead, which `PageFiles` finds by the same rules as `tooling/build/serve.mjs`: the address with .html behind it, and one
file for all recipes.

Health Connect replaces a record when one with the same id and a later version comes, so the ids are made from the date.
The food record is built by a call with 42 nutrients in the order of the alphabet, without names in Java: a new one is
counted off in the documentation of Health Connect. An amount that is not known is null, and never 0.

## Building it

**Source:** `mobile/scripts/build-apk.sh`, `mobile/android/app/build.gradle`

`npm run apk` makes `gramiette-<version>.apk` in the current folder, or in the one named after `--`.

| Variable | Is |
| --- | --- |
| JAVA_HOME | a JDK from 17 to 24; one builds everything, as Capacitor's modules are set down from 21 to 17 |
| `ANDROID_HOME` | the Android SDK with its build tools |
| `REBUILD=1` | builds the pages again even when they are there |
| `GRAMIETTE_SIGNING` | the full path of a properties file with `storeFile`, `storePassword`, `keyAlias` and `keyPassword` |

Without the last one the result is a debug app, which installs beside the real one with a diary of its own. The APK holds
no list of its dependencies that only Google could read, because F-Droid refuses that.

## Rules

### 1. Java does what the page cannot

**Do:** Add Java only for what goes on while the page sleeps or what a web view has no door for, and let the page decide the rest.
**Why:** What stands in Java has to be written a second time for every other phone, and no test here runs it.

### 2. Nothing written by the person is lost with the app

**Do:** Write each place as it comes, and a backup into the app's cache first, then copy it, read it back and compare.
**Why:** Android ends an app at any moment, and half a backup looks like a whole one in a list of files.

### 3. Only own files are deleted

**Do:** Delete from the backup folder only what stands in the list of files this app finished, by its address and never by its name.
**Why:** The folder belongs to the person, who may keep anything else there.

### 4. Whatever keeps the phone awake ends by itself

**Do:** Take a wake lock for a few minutes and take it again with every place or percent.
**Why:** One that stays behind empties the battery, and nobody sees why.

### 5. Nothing is asked of a service of Google's

**Do:** Take places from the phone's own receiver and codes from zxing-cpp inside the app.
**Why:** The app runs on phones without those services, and nothing about a person leaves the phone.

### 6. Nothing opens the app at any page

**Do:** Add an address to `PATHS` of `MainActivity` before the widget or a notice opens it.
**Why:** Any app may start this activity, so only these pages open from outside.

### 7. A colour of the launch screen is that of the page

**Do:** Change `mobile/android/app/src/main/res/values/colors.xml` and the one in `mobile/android/app/src/main/res/values-night/` together with the ground and ink in `src/app/styles/colours.css`.
**Why:** The launch screen, the first picture and the first page are read as one.
