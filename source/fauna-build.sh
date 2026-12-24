#!/bin/sh
# A quick engine for looking at animals. Not for release: use forge.sh for that.
# With a number it holds only that animal's file, so a mistake in another one
# doesn't stop it.
#   sh source/fauna-build.sh out.wasm [number]
set -eu
"${ZIG:-zig}" c++ -target wasm32-freestanding -std=c++20 -Wno-deprecated-enum-float-conversion -fno-exceptions -fno-rtti -nostdlib -O0 -g0 -fno-sanitize=undefined -DFAUNA_LOOK ${2:+-DFAUNA_ONLY=$2} -mbulk-memory -ffast-math -fno-associative-math -Wl,--no-entry -Wl,--export-memory -Wl,--export-table -Wl,-z,stack-size=2097152 source/earth.cpp -o "$1"
# Each build leaves a large object in the compiler's cache. Drop the old ones.
find "${ZIG_GLOBAL_CACHE_DIR:-$HOME/.cache/zig}/o" -name earth.o -mmin +3 -delete 2>/dev/null || true
