#!/usr/bin/env bash
# Builds the Android app: gramiette-<version>.apk, in the folder given (default: the current one).
#
#   npm run apk [-- out-dir]
#
#   JAVA_HOME        a JDK, 17 to 24
#   ANDROID_HOME     the Android SDK, with build-tools
#   REBUILD=1        builds .build/app/ again even when it is there
#   GRAMIETTE_SIGNING  the full path of a properties file with storeFile, storePassword, keyAlias and
#                    keyPassword, never in this repository. To make the key it points at:
#                    keytool -genkeypair -v -keystore release.keystore -alias gramiette \
#                      -keyalg RSA -keysize 4096 -validity 10000
#
# Android only installs an update signed with the same key, so keep a copy of both files. Without them
# this builds gramiette-<version>-debug.apk, which installs next to the real app, for trying out.
set -euo pipefail

MOBILE=$(cd "$(dirname "$0")/.." && pwd)
OUT=$(mkdir -p "${1:-$PWD}" && cd "${1:-$PWD}" && pwd)
: "${ANDROID_HOME:?set ANDROID_HOME to the Android SDK}"
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
export ANDROID_HOME

# nobody gets an app out of code that breaks the rules
node "$MOBILE/../tooling/check.mjs"

cd "$MOBILE"
VER=$(node -p "require('../package.json').version")
[ -d node_modules/@capacitor/android ] || npm ci
if [ "${REBUILD:-0}" = 1 ] || [ ! -f ../.build/app/index.html ] || [ ! -f ../.build/app/engine/seed.bundle ]; then
  (cd .. && node tooling/build/build.mjs)
fi
npx cap sync android

if [ -n "${GRAMIETTE_SIGNING:-}" ]; then TYPE=release; ID=io.github.oktylab.portion; NAME="gramiette-$VER.apk"
else TYPE=debug; ID=io.github.oktylab.portion.debug; NAME="gramiette-$VER-debug.apk"; echo "GRAMIETTE_SIGNING is not set: building the debug app"; fi
(cd android && ./gradlew --no-daemon --console=plain -Dorg.gradle.workers.max=2 "assemble${TYPE^}")

cp "android/app/build/outputs/apk/$TYPE/app-$TYPE.apk" "$OUT/$NAME"

# what the APK says about itself, and whose key signed it
"$BT/apksigner" verify --print-certs "$OUT/$NAME" | grep "SHA-256"
SAYS=$("$BT/aapt2" dump badging "$OUT/$NAME")
grep -E "^(package|targetSdkVersion|application-label|uses-permission):" <<<"$SAYS"
grep -q "^package: name='$ID' .*versionName='$VER'" <<<"$SAYS" || { echo "the APK is not $ID $VER" >&2; exit 1; }
ls -lh "$OUT/$NAME"
