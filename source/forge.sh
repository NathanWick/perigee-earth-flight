#!/bin/sh
set -eu
# Keep grouped eye-relative subtraction intact at planetary distances.
# Zig 0.13 (clang), freestanding WebAssembly with no C library or runtime.
"${ZIG:-zig}" c++ -target wasm32-freestanding -std=c++20 -Wno-deprecated-enum-float-conversion -fno-exceptions -fno-rtti -nostdlib -O3 -mbulk-memory -ffast-math -fno-associative-math -Wl,--no-entry -Wl,--export-memory -Wl,--export-table -Wl,--strip-all -Wl,-z,stack-size=2097152 source/earth.cpp -o public/earth3d.wasm
