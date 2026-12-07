#!/bin/bash
# Builds Вайбкет Офіс for Mac without an Apple certificate: one DMG for Apple Silicon and one for Intel, signed ad hoc.
# macOS blocks such an app on first launch; the user allows it once in System Settings → Privacy & Security → "Open Anyway".
# The signed and notarized build is made by mac-release.sh on a Mac that has a Developer ID; its DMGs replace these in the release.
# Usage (GitHub Actions, macOS runner):  bash desktop/scripts/mac-unsigned.sh
set -euo pipefail
cd "$(dirname "$0")/.."
npm run prep
rm -rf dist
VER="$(node -p "require('./package.json').version")"
HOST="$(uname -m)"; [ "$HOST" = "arm64" ] || HOST=x64
for ARCH in arm64 x64; do
  CSC_IDENTITY_AUTO_DISCOVERY=false npx electron-builder --mac dir --$ARCH \
    -c.mac.identity=- -c.mac.hardenedRuntime=false -c.mac.notarize=false --publish never
  if [ "$ARCH" = "arm64" ]; then DIR=dist/mac-arm64; else DIR=dist/mac; fi
  APP="$(ls -d "$DIR"/*.app | head -1)"
  # Apple Silicon refuses to start an app whose signature broke during packaging: sign ad hoc again, inside out
  xattr -cr "$APP"
  codesign --force --deep --sign - "$APP"
  codesign --verify --deep --strict "$APP"
  echo "Підпис ad hoc ок: $APP"
  if [ "$ARCH" = "$HOST" ]; then
    # smoke test on the runner's own architecture: the app has to stay alive for a few seconds
    BIN="$APP/Contents/MacOS/$(ls "$APP/Contents/MacOS" | head -1)"
    "$BIN" >/dev/null 2>&1 & PID=$!
    sleep 8
    if kill -0 "$PID" 2>/dev/null; then echo "Запуск ок ($ARCH)"; kill "$PID" 2>/dev/null || true; else echo "::warning::Застосунок не втримався запущеним на раннері ($ARCH)"; fi
  fi
  STAGE="$(mktemp -d)"
  cp -R "$APP" "$STAGE/"
  ln -s /Applications "$STAGE/Applications"
  hdiutil create -volname "Вайбкет Офіс" -srcfolder "$STAGE" -ov -format UDZO "dist/VaibvetOffice-$VER-mac-$ARCH.dmg"
  rm -rf "$STAGE" "$DIR"
done
ls -la dist/*.dmg
