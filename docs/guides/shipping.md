# Shipping

## The APK

**Source:** `mobile/scripts/build-apk.sh`, `mobile/android/app/build.gradle`

`npm run apk` checks the code, then leaves `gramiette-<version>.apk` in the current folder, or in the one named after `--`. It reads:

| Variable | Holds |
| --- | --- |
| JAVA_HOME | A JDK from 17 to 24 |
| `ANDROID_HOME` | The Android SDK with its build tools |
| `REBUILD` | `1` to build the pages again even when they are there |
| `GRAMIETTE_SIGNING` | The full path of a properties file with `storeFile`, `storePassword`, `keyAlias` and `keyPassword`; without it the result is a debug app, which installs beside the real one with a diary of its own |

The APK leaves out the list of its dependencies, which only Google can read and F-Droid refuses.

## Rules

### 1. Test it yourself

**Do:** Call work done after running it the way a person uses it: the test, the screen at several sizes in both themes and languages, the app on a phone; say plainly what was not checked.
**Why:** Code that compiles and a screen that works are different claims, and the second one was asked for.

### 2. Commits and publishing wait for the owner

**Do:** Commit, push, publish or open a repository only when the owner asked for that step, on a branch, with a message about the change and no line that credits a tool.
**Why:** The owner approves the design and the code before anything is public, and wants no such line in the history.

### 3. Keys stay out of the repository

**Do:** Keep the signing key and its password outside the repository, and stop when a file to be committed holds a key, a certificate or a token.
**Why:** Whoever has the signing key can publish an update every phone accepts, and a pushed secret stays in the history.

### 4. One key and one id for good

**Do:** Sign every release with the same key, keep the application id, and raise the version in `package.json`, which `versionCode` is made from.
**Why:** Android refuses an update with another key or a lower number and takes another id for another app; the only way past each is a new, empty diary.

### 5. A new version opens old data

**Do:** Before a release, install the last one on a phone or an emulator, fill in a few days and save an export of everything, then install the new one over it and restore that export.
**Why:** The phone holds the only copy of the diary, and a migration that fails there can be repaired by nobody.

### 6. A release says what changed for a person

**Do:** Write the version into `CHANGELOG.md` in the words of somebody who uses the app, a short form of it in both languages into `mobile/android/app/fastlane/metadata/android/` under the version's `versionCode`, and publish the APK with its `.sha256`.
**Why:** The download page links to the changelog, F-Droid shows the short form, and their readers decide by it whether to update.

### 7. The source stays offered

**Do:** Keep the licence, `NOTICE.md` and the licence page of the app true to what ships, with the address of this source.
**Why:** The AGPL and the licences of the food data and the maps ask for exactly this.
