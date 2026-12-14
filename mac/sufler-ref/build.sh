#!/bin/bash
# Збирає ту саму (пісочну, універсальну) збірку, що піде в App Store, і ставить у /Applications.
# Локальний підпис ad-hoc; для App Store архів робиться в Xcode (див. AppStore/ЯК_ПОДАТИ.md).
set -euo pipefail
cd "$(dirname "$0")"
xcodebuild -project Sufler.xcodeproj -scheme Sufler -configuration Release -derivedDataPath .xcode \
  -destination 'generic/platform=macOS' CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM= -quiet build
APP="/Applications/Суфлер.app"
rm -rf "$APP"
ditto .xcode/Build/Products/Release/Sufler.app "$APP"
echo "Готово: $APP"
