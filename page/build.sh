#!/bin/sh
# Builds the web pages into out/site: index.html (the intro), app.html (the whole app, on the made-up notes of
# view/sample.blood). Builds the icon set and its page, a site of its own, into out/hemoji.
# Needs Blood 0.0.21, node, ffmpeg, and rustc's linker.
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.blood/bin:$PATH"
: "${BLOOD_WASM_LD:=$(command ls "$(rustc --print sysroot)"/lib/rustlib/*/bin/gcc-ld/wasm-ld | head -1)}"
export BLOOD_WASM_LD
mkdir -p out/site out/hemoji
blood build marrow.web.open_surface --target wasm32-unknown-unknown --emit cdylib -o out/marrow.wasm
node page/bundle.mjs out/marrow.wasm out/site
mv out/site/hemoji.html out/hemoji/index.html
node page/hemoji/export.mjs out/hemoji/hemoji
node page/hemoji/film.mjs out/hemoji
cp page/favicon.ico page/apple-touch-icon.png out/site/
cp page/hemoji/favicon.ico page/hemoji/apple-touch-icon.png out/hemoji/
cp LICENSE out/hemoji/hemoji/
rm -f out/hemoji/hemoji.zip
(cd out/hemoji && zip -qr hemoji.zip hemoji)
cp docs/ask.mp4 docs/ask.jpg docs/ask-narrow.mp4 docs/ask-narrow.jpg out/site/
{ cat page/licences.txt; echo; cat LICENSE; echo; cat page/ui/LICENSE; echo; cat page/fonts/OpenMono-OFL.txt; echo; cat page/fonts/anton-OFL.txt; echo; cat page/fonts/Marrow-Torn-OFL.txt; } > out/site/licences.txt
cp out/site/licences.txt out/hemoji/
command ls -l out/site out/hemoji
