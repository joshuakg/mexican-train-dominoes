#!/usr/bin/env bash
#
# Build the Android app on this machine instead of on EAS.
#
#   ./scripts/build-android-local.sh            # release AAB (for Play)
#   ./scripts/build-android-local.sh apk        # release APK (sideloadable)
#   ./scripts/build-android-local.sh debug      # debug APK, fastest
#
# Useful for chasing Gradle failures without spending an EAS build on each
# attempt. The output is signed with a local debug key, so it is fine for
# testing but NOT for uploading to Play — use `npm run build:android` for that,
# which signs with the upload key EAS holds.
#
# There is no system JDK on this machine (JAVA_HOME points at a JetBrains
# runtime that no longer exists), so this uses the JDK bundled with Android
# Studio rather than asking anyone to install another one.

set -uo pipefail

TARGET="${1:-aab}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1

die() { echo "error: $*" >&2; exit 1; }
step() { echo; echo "==> $*"; }

STUDIO_JBR="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
if [ -x "$STUDIO_JBR/bin/java" ]; then
  export JAVA_HOME="$STUDIO_JBR"
elif [ -n "${JAVA_HOME:-}" ] && [ -x "${JAVA_HOME}/bin/java" ]; then
  : # a working JAVA_HOME was already set
else
  die "no usable JDK. Install Android Studio, or set JAVA_HOME to a real JDK."
fi
export PATH="$JAVA_HOME/bin:$PATH"

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
[ -d "$ANDROID_HOME" ] || die "Android SDK not found at $ANDROID_HOME"

echo "java     : $(java -version 2>&1 | head -1)"
echo "JAVA_HOME: $JAVA_HOME"
echo "SDK      : $ANDROID_HOME"

step "Generating the native project"
# The real AdMob IDs come from eas.json on EAS builds only, so a local build
# falls back to Google's test IDs — which is what we want here: a local release
# binary must never serve real ads against the live units.
npx expo prebuild --platform android --clean --no-install \
  || die "prebuild failed"

case "$TARGET" in
  aab)   TASK=":app:bundleRelease"; OUT="android/app/build/outputs/bundle/release" ;;
  apk)   TASK=":app:assembleRelease"; OUT="android/app/build/outputs/apk/release" ;;
  debug) TASK=":app:assembleDebug"; OUT="android/app/build/outputs/apk/debug" ;;
  *)     die "unknown target '$TARGET' (expected aab, apk or debug)" ;;
esac

step "Running gradlew $TASK"
( cd android && ./gradlew "$TASK" --console=plain ) || die "gradle build failed"

step "Output"
find "$OUT" -maxdepth 1 -type f \( -name "*.aab" -o -name "*.apk" \) 2>/dev/null \
  | while read -r f; do
      printf "  %s  (%s)\n" "$f" "$(du -h "$f" | cut -f1)"
    done

echo
echo "Local builds are signed with a debug key and cannot be uploaded to Play."
echo "For a release binary run: npm run build:android"
