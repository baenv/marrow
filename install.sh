#!/bin/sh
# Builds marrow and puts Marrow.app in ~/Applications.
set -eu
cd "$(dirname "$0")"
[ "$(uname)" = Darwin ] || { echo "This script is for a Mac." >&2; exit 1; }
xcrun --find clang >/dev/null 2>&1 || { echo "Install Apple's command line tools first: xcode-select --install" >&2; exit 1; }
PATH="$HOME/.blood/bin:$PATH"
if ! command -v blood >/dev/null; then
  echo "Installing the Blood compiler in ~/.blood"
  tmp=$(mktemp -d)
  curl -fsSL -o "$tmp/install.sh" https://github.com/anomalyco/blood/raw/v0.0.21/tools/install/install.sh
  sh "$tmp/install.sh" --version 0.0.21
fi
mkdir -p out
blood build marrow.app.main -o out/marrow
app="$HOME/Applications/Marrow.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources/fonts"
cp page/fonts/* "$app/Resources/fonts/"
cp app/Marrow.icns "$app/Resources/"
cp out/marrow "$app/MacOS/marrow"
cat > "$app/Info.plist" <<'P'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Marrow</string>
<key>CFBundleIdentifier</key><string>local.marrow</string>
<key>CFBundleExecutable</key><string>marrow</string>
<key>CFBundleIconFile</key><string>Marrow</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>0.1.0</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
P
codesign --force --sign - "$HOME/Applications/Marrow.app"
touch "$HOME/Applications/Marrow.app" # So Finder and the Dock read the icon again.
echo "Done. Open it with: open ~/Applications/Marrow.app"
