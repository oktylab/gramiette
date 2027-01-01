#!/usr/bin/env bash
set -euo pipefail

########################################################################################################################
########################################################################################################################
MOBILE=$(cd "$(dirname "$0")/.." && pwd)
OUT=$(mkdir -p "${1:-$PWD}" && cd "${1:-$PWD}" && pwd)
: "${ANDROID_HOME:?set ANDROID_HOME to the Android SDK}"
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
export ANDROID_HOME

########################################################################################################################
########################################################################################################################
(cd "$MOBILE/.." && npm run check)

########################################################################################################################
########################################################################################################################
cd "$MOBILE"
VER=$(node -p "require('../package.json').version")
[ -d node_modules/@capacitor/android ] || npm ci
if [ "${REBUILD:-0}" = 1 ] || [ ! -f ../.build/app/index.html ] || [ ! -f ../.build/app/engine/seed.bundle ]; then
  (cd .. && npm run build)
fi
npx cap sync android

########################################################################################################################
########################################################################################################################
if [ -n "${GRAMIETTE_SIGNING:-}" ]; then TYPE=release; ID=io.github.oktylab.gramiette; NAME="gramiette-$VER.apk"
else TYPE=debug; ID=io.github.oktylab.gramiette.debug; NAME="gramiette-$VER-debug.apk"; echo "GRAMIETTE_SIGNING is not set: building the debug app"; fi
(cd android && ./gradlew --no-daemon --console=plain -Dorg.gradle.workers.max=2 :app:testDebugUnitTest "assemble${TYPE^}")

########################################################################################################################
########################################################################################################################
cp "android/app/build/outputs/apk/$TYPE/app-$TYPE.apk" "$OUT/$NAME"

########################################################################################################################
########################################################################################################################
"$BT/apksigner" verify --print-certs "$OUT/$NAME" | grep "SHA-256"
SAYS=$("$BT/aapt2" dump badging "$OUT/$NAME")
grep -E "^(package|targetSdkVersion|application-label|uses-permission):" <<<"$SAYS"
grep -q "^package: name='$ID' .*versionName='$VER'" <<<"$SAYS" || { echo "the APK is not $ID $VER" >&2; exit 1; }
ls -lh "$OUT/$NAME"
