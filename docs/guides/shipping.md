# Shipping

## Rules

### 1. Commits and publishing wait for the owner

**Do:** Commit, push, publish or open a repository only when the owner asked for that step, on a branch, with a message about the change and no line that credits a tool.
**Why:** The owner approves the design and the code before anything is public, and wants no such line in the history.

### 2. Keys stay out of the repository

**Do:** Keep the signing key and its password outside the repository, and stop when a file to be committed holds a key, a certificate or a token.
**Why:** Whoever has the signing key can publish an update every phone accepts, and a pushed secret stays in the history.

### 3. The app is signed with one key for good

**Do:** Sign every release with the same key and raise `versionCode` each time.
**Why:** Android refuses an update signed with another key, and the only way past that is to uninstall, which deletes the diary.

### 4. A new version opens old data

**Do:** Before a release, install the last one on a phone or an emulator, fill in a few days and save a backup, then install the new one over it and restore that backup.
**Why:** The phone holds the only copy of the diary, and a migration that fails there can be repaired by nobody.

### 5. The source stays offered

**Do:** Keep the licence, `NOTICE.md` and the in-app licence page true to what ships, with the address of this source.
**Why:** The AGPL asks for exactly this.

### 6. A release says what changed for a person

**Do:** Add the version to `CHANGELOG.md` in the words of somebody who uses the app, and no word about the code.
**Why:** The file is what the download page links to, and its readers decide by it whether to update.
