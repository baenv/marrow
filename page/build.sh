#!/bin/sh
# Builds the web pages into out/site: index.html (the intro), app.html (the whole app, on the made-up notes of
# view/sample.blood) and hemoji.html (the icon set, with its files). Needs Blood 0.0.21, node, ffmpeg, and rustc's linker.
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.blood/bin:$PATH"
: "${BLOOD_WASM_LD:=$(command ls "$(rustc --print sysroot)"/lib/rustlib/*/bin/gcc-ld/wasm-ld | head -1)}"
export BLOOD_WASM_LD
mkdir -p out/site
blood build marrow.web.open_surface --target wasm32-unknown-unknown --emit cdylib -o out/marrow.wasm
node page/bundle.mjs out/marrow.wasm out/site
node page/hemoji/export.mjs out/site/hemoji
cp LICENSE out/site/hemoji/
rm -f out/site/hemoji.zip
(cd out/site && zip -qr hemoji.zip hemoji)
cp docs/intro.mp4 docs/intro.jpg docs/ask.mp4 docs/ask.jpg docs/ask-narrow.mp4 docs/ask-narrow.jpg out/site/
{ cat page/licences.txt; echo; cat LICENSE; echo; cat page/ui/LICENSE; echo; cat page/fonts/OpenMono-OFL.txt; echo; cat page/fonts/anton-OFL.txt; } > out/site/licences.txt
command ls -l out/site
