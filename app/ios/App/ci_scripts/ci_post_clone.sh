#!/bin/sh
# Xcode Cloud runs this right after it clones the repository, before it builds.
# The repo holds the site and the native shell, but not what they are built from:
# node_modules, www/ (the site bundle), App/public and the CocoaPods (Pods/) are made
# here, the same way as on the Mac and in .github/workflows/ios.yml:
#   npm ci  ->  npm run web  ->  npx cap sync ios  ->  pod install
#
# Since 27.12.2026 this script died on Xcode Cloud with exit code 134 (a program aborted),
# while the same npm steps passed on GitHub for the same commits: the crash came from a
# tool on Apple's build machine, not from the site. So now:
#   - Node comes from nodejs.org as one pinned, checksummed archive instead of Homebrew,
#     and no longer depends on which Homebrew bottles the image happens to carry;
#   - every step prints its name first, and on failure the log names the step that broke.
set -eu

export HOMEBREW_NO_AUTO_UPDATE=1
export HOMEBREW_NO_INSTALL_CLEANUP=1
export HOMEBREW_NO_ENV_HINTS=1

REPO="${CI_PRIMARY_REPOSITORY_PATH:-$(cd "$(dirname "$0")/../../../.." && pwd)}"
APP="$REPO/app"
IOS="$APP/ios/App"
TMP="${TMPDIR:-/tmp}"

STEP="start"
step() { STEP="$*"; echo "ci_post_clone: ==> $STEP"; }
trap 'code=$?; if [ "$code" -ne 0 ]; then echo "ci_post_clone: FAILED at step \"$STEP\" (exit $code)"; fi' EXIT

step "machine"
sw_vers 2>/dev/null || uname -a
xcodebuild -version 2>/dev/null || true
if command -v brew >/dev/null 2>&1; then brew --version | head -n 1; else echo "no Homebrew"; fi

# Node 22, as in the GitHub workflows. Pinned; hashes from nodejs.org/dist/v22.24.0/SHASUMS256.txt
NODE_VERSION="22.24.0"
step "node $NODE_VERSION"
case "$(uname -m)" in
  arm64)  NODE_ARCH="darwin-arm64"; NODE_SHA="3c50870c74752340f1413be9b5005f1b1d71dbbe8e1a890a9425568614a75b5b" ;;
  x86_64) NODE_ARCH="darwin-x64";   NODE_SHA="c31d8e8e0312aa534472f9bbc08745cc00df11ec32038a29a52c34a486478741" ;;
  *) echo "unknown CPU: $(uname -m)"; exit 1 ;;
esac
NODE_DIR="$TMP/node-v$NODE_VERSION-$NODE_ARCH"
if [ ! -x "$NODE_DIR/bin/node" ]; then
  TARBALL="$TMP/node-v$NODE_VERSION-$NODE_ARCH.tar.gz"
  curl -fsSL --retry 3 -o "$TARBALL" "https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-$NODE_ARCH.tar.gz"
  echo "$NODE_SHA  $TARBALL" | shasum -a 256 -c -
  mkdir -p "$NODE_DIR"
  tar -xzf "$TARBALL" -C "$NODE_DIR" --strip-components 1
  rm -f "$TARBALL"
fi
PATH="$NODE_DIR/bin:$PATH"
export PATH
echo "node $(node -v), npm $(npm -v)"

# CocoaPods: use the image's copy if there is one, else Homebrew's
step "cocoapods"
if ! command -v pod >/dev/null 2>&1; then
  brew install cocoapods
fi
echo "pod $(pod --version)"

cd "$APP"
step "npm ci"
npm ci --no-audit --no-fund
step "npm run web"
npm run web
step "cap sync ios"
npx cap sync ios        # copies www/ into App/public, writes capacitor.config.json and config.xml

# cap sync skips pod install quietly when it cannot run it, so run it here and check the result
cd "$IOS"
step "pod install"
pod install
test -f "Pods/Target Support Files/Pods-App/Pods-App.debug.xcconfig"
step "done"
echo "ci_post_clone: web bundle and Pods ready"
