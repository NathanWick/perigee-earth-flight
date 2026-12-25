#!/bin/sh
# The land for the server (source/scout.cpp). Run after source/forge.sh
# whenever the shape of the land, its rivers or its ponds change, then
# node source/scout-atlas.mjs. source/test-scout.mjs fails if it was forgotten.
set -eu
"${ZIG:-zig}" c++ -target wasm32-freestanding -std=c++20 -Wno-deprecated-enum-float-conversion -fno-exceptions -fno-rtti -nostdlib -O2 -mbulk-memory -ffast-math -fno-associative-math -Wl,--no-entry -Wl,--export-memory -Wl,--strip-all -Wl,-z,stack-size=2097152 source/scout.cpp -o public/scout.wasm
