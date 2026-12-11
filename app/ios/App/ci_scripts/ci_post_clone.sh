#!/bin/sh
# Xcode Cloud runs this right after it clones the repository, before it builds.
# The repo holds the site and the native shell, but not what they are built from:
# node_modules, www/ (the site bundle), App/public and the CocoaPods (Pods/) are made
# here, the same way as on the Mac and in .github/workflows/ios.yml:
#   npm ci  ->  npm run web  ->  npx cap sync ios  ->  pod install
set -eu

export HOMEBREW_NO_AUTO_UPDATE=1
export HOMEBREW_NO_INSTALL_CLEANUP=1
export HOMEBREW_NO_ENV_HINTS=1

REPO="${CI_PRIMARY_REPOSITORY_PATH:-$(cd "$(dirname "$0")/../../../.." && pwd)}"
APP="$REPO/app"
IOS="$APP/ios/App"

# Node 22, as in the GitHub workflow; the Xcode Cloud image has Homebrew but no Node
if ! command -v node >/dev/null 2>&1; then
  brew install node@22
  PATH="$(brew --prefix node@22)/bin:$PATH"
  export PATH
fi
echo "node $(node -v), npm $(npm -v)"

# CocoaPods: use the image's copy if there is one
if ! command -v pod >/dev/null 2>&1; then
  brew install cocoapods
fi
echo "pod $(pod --version)"

cd "$APP"
npm ci --no-audit --no-fund
npm run web
npx cap sync ios        # copies www/ into App/public, writes capacitor.config.json and config.xml

# cap sync skips pod install quietly when it cannot run it, so run it here and check the result
cd "$IOS"
pod install
test -f "Pods/Target Support Files/Pods-App/Pods-App.debug.xcconfig"
echo "ci_post_clone: web bundle and Pods ready"
