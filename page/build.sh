#!/bin/sh
# Builds the web pages into out/site: index.html (the intro) and app.html (the whole app), each one file.
# Both show only the made-up notes of view/sample.blood. Needs Blood 0.0.21, node, and rustc for its wasm linker.
set -eu
cd "$(dirname "$0")/.."
PATH="$HOME/.blood/bin:$PATH"
: "${BLOOD_WASM_LD:=$(command ls "$(rustc --print sysroot)"/lib/rustlib/*/bin/gcc-ld/wasm-ld | head -1)}"
export BLOOD_WASM_LD
mkdir -p out/site
blood build marrow.web.open_surface --target wasm32-unknown-unknown --emit cdylib -o out/marrow.wasm
node page/bundle.mjs out/marrow.wasm out/site
cp docs/intro.mp4 docs/intro.jpg docs/ask.mp4 docs/ask.jpg docs/ask-narrow.mp4 docs/ask-narrow.jpg out/site/
{ cat page/licences.txt; echo; cat LICENSE; echo; cat page/ui/LICENSE; echo; cat page/fonts/OpenMono-OFL.txt; echo; cat page/fonts/anton-OFL.txt; } > out/site/licences.txt
command ls -l out/site
