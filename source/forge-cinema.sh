#!/bin/sh
set -eu
"${ZIG:-zig}" c++ -target wasm32-freestanding -fno-exceptions -fno-rtti -nostdlib -O3 -mbulk-memory -ffast-math -fno-associative-math -Wl,--no-entry -Wl,--export-memory -Wl,--strip-all -Wl,-z,stack-size=2097152 source/cinema.cpp -o public/cinema.wasm
