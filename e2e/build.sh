#!/bin/bash
# Builds the app that the flows run: Release, for the simulator, on the local server.
set -euo pipefail
cd "$(dirname "$0")/.."
export LANG=en_US.UTF-8

server_url=$(node -p "require('./e2e/settings.json').serverUrl")
products=ios/build/e2e/Build/Products/Release-iphonesimulator
app=$products/KicksFolio.app

if [ ! -d ios ]; then
	echo 'No ios/ folder. Run "pnpm exec expo prebuild --platform ios" first.' >&2
	exit 1
fi

# Prepares sources that each "pnpm install" removes.
(cd ios && pod install)

# Signed on this Mac only: no Apple certificate is needed.
xcodebuild build -quiet \
	-workspace ios/KicksFolio.xcworkspace -scheme KicksFolio \
	-configuration Release -destination 'generic/platform=iOS Simulator' \
	-derivedDataPath ios/build/e2e \
	ARCHS=arm64 CODE_SIGN_IDENTITY=- CODE_SIGNING_REQUIRED=NO \
	EXPO_PUBLIC_SERVER_URL="$server_url"

# Otherwise the app could replace itself with a published update.
/usr/libexec/PlistBuddy -c 'Set :EXUpdatesEnabled false' "$app/Expo.plist"
codesign --force --sign - --preserve-metadata=entitlements "$app"

echo "Built $app"
