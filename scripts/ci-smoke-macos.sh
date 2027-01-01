#!/usr/bin/env bash
# Mounts the universal DMG, checks bundle metadata and architectures, launches the app
# (including the single-instance handoff), and cleans up. Runs on GitHub's macOS runner.
set -euo pipefail

VERSION="${1:?Usage: scripts/ci-smoke-macos.sh <version>}"
DMG="release-assets/2027-Planner-${VERSION}-macos-universal.dmg"
[ -f "$DMG" ] || { echo "Missing DMG: $DMG" >&2; exit 1; }

WORK="$(mktemp -d /tmp/planner-smoke.XXXXXX)"
MOUNT="$WORK/mnt"
MOUNTED=0
APP_PID=""

cleanup() {
  if [ -n "$APP_PID" ] && kill -0 "$APP_PID" 2>/dev/null; then
    kill "$APP_PID" 2>/dev/null || true
    wait "$APP_PID" 2>/dev/null || true
  fi
  if [ "$MOUNTED" = "1" ]; then
    hdiutil detach "$MOUNT" -quiet -force || true
  fi
  rm -rf "$WORK"
}
trap cleanup EXIT

mkdir -p "$MOUNT"
echo "Mounting $DMG"
hdiutil attach "$DMG" -nobrowse -readonly -mountpoint "$MOUNT" >/dev/null
MOUNTED=1

APP_SRC="$(find "$MOUNT" -maxdepth 1 -name '*.app' -print -quit)"
[ -n "$APP_SRC" ] || { echo "No .app bundle found in the DMG." >&2; exit 1; }
echo "Found $(basename "$APP_SRC")"
cp -R "$APP_SRC" "$WORK/"
APP="$WORK/$(basename "$APP_SRC")"
PLIST="$APP/Contents/Info.plist"
[ -f "$PLIST" ] || { echo "Missing Info.plist in app bundle." >&2; exit 1; }

plist_value() {
  /usr/libexec/PlistBuddy -c "Print :$1" "$PLIST" 2>/dev/null || true
}

BUNDLE_ID="$(plist_value CFBundleIdentifier)"
[ "$BUNDLE_ID" = "com.quietledger.planner" ] || {
  echo "Unexpected CFBundleIdentifier: '$BUNDLE_ID'" >&2; exit 1;
}
SHORT_VERSION="$(plist_value CFBundleShortVersionString)"
[ "$SHORT_VERSION" = "$VERSION" ] || {
  echo "Unexpected CFBundleShortVersionString: '$SHORT_VERSION' (expected $VERSION)" >&2; exit 1;
}
MIN_OS="$(plist_value LSMinimumSystemVersion)"
case "$MIN_OS" in
  11.0|11.0.0) ;;
  *) echo "Unexpected LSMinimumSystemVersion: '$MIN_OS' (expected 11.0)" >&2; exit 1 ;;
esac

BIN_NAME="$(plist_value CFBundleExecutable)"
[ -n "$BIN_NAME" ] || { echo "Missing CFBundleExecutable." >&2; exit 1; }
BIN="$APP/Contents/MacOS/$BIN_NAME"
[ -x "$BIN" ] || { echo "App executable is missing or not executable: $BIN" >&2; exit 1; }

ARCHS="$(lipo -archs "$BIN")"
echo "Architectures: $ARCHS"
case " $ARCHS " in
  *" arm64 "*) ;;
  *) echo "Universal binary is missing arm64." >&2; exit 1 ;;
esac
case " $ARCHS " in
  *" x86_64 "*) ;;
  *) echo "Universal binary is missing x86_64." >&2; exit 1 ;;
esac

ICON_NAME="$(plist_value CFBundleIconFile)"
if [ -n "$ICON_NAME" ]; then
  if [ ! -f "$APP/Contents/Resources/$ICON_NAME" ] && [ ! -f "$APP/Contents/Resources/$ICON_NAME.icns" ]; then
    echo "App icon missing from Resources: $ICON_NAME" >&2
    exit 1
  fi
else
  ls "$APP/Contents/Resources/"*.icns >/dev/null 2>&1 || {
    echo "No .icns icon found in Resources." >&2; exit 1;
  }
fi

hdiutil detach "$MOUNT" -quiet -force
MOUNTED=0

echo "Launching $BIN"
"$BIN" >"$WORK/app.log" 2>&1 &
APP_PID=$!
sleep 10
if ! kill -0 "$APP_PID" 2>/dev/null; then
  echo "App exited during startup. Log:" >&2
  cat "$WORK/app.log" >&2 || true
  exit 1
fi

echo "First instance is running (pid $APP_PID); launching a second instance..."
"$BIN" >"$WORK/app2.log" 2>&1 &
SECOND_PID=$!
deadline=$((SECONDS + 15))
while kill -0 "$SECOND_PID" 2>/dev/null && [ "$SECONDS" -lt "$deadline" ]; do
  sleep 0.5
done
if kill -0 "$SECOND_PID" 2>/dev/null; then
  kill "$SECOND_PID" 2>/dev/null || true
  echo "A second app instance stayed open instead of handing off to the first." >&2
  exit 1
fi
wait "$SECOND_PID" 2>/dev/null || true

if ! kill -0 "$APP_PID" 2>/dev/null; then
  echo "The first app instance exited when a second instance was launched. Log:" >&2
  cat "$WORK/app.log" >&2 || true
  exit 1
fi

kill "$APP_PID" 2>/dev/null || true
wait "$APP_PID" 2>/dev/null || true
APP_PID=""
echo "macOS DMG smoke test PASS"
