#!/usr/bin/env bash
# Builds the WebAssembly engines that web/ runs in the browser, one for each
# genre, from the commits pinned in the workspace Cargo.toml. daily-gen uses
# the same rev of an engine, so the browser and the daily puzzles share one
# generator and solver.
#
# Output: web/vendor/skyscrapers-generator, web/vendor/guchopa-wasm and
# web/vendor/zebra-loop-wasm, wasm-pack packages that web/package.json installs
# as file: dependencies. Run this before `npm ci` in web/, and again after
# changing a rev.
#
# Needs git, wasm-pack and the wasm32-unknown-unknown Rust target.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# build REPOSITORY DEPENDENCY CRATE builds the crate in the directory CRATE of
# github.com/sugyan/REPOSITORY, at the rev that Cargo.toml pins for DEPENDENCY.
build() {
  local repository="$1" dependency="$2" crate="$3"

  local rev
  rev="$(sed -nE "s/^$dependency = \{.* rev = \"([0-9a-f]{40})\".*$/\1/p" "$root/Cargo.toml")"
  if [[ -z "$rev" ]]; then
    echo "build-engine-wasm: no 40-character $dependency rev in Cargo.toml" >&2
    exit 1
  fi

  # One checkout per rev under target/, which is gitignored and reused across
  # runs. Fetching a single commit keeps the download small.
  local src="$root/target/$repository/$rev"
  if [[ "$(git -C "$src" rev-parse HEAD 2>/dev/null || true)" != "$rev" ]]; then
    rm -rf "$src"
    git init -q "$src"
    git -C "$src" fetch -q --depth 1 "https://github.com/sugyan/$repository" "$rev"
    git -C "$src" -c advice.detachedHead=false checkout -q FETCH_HEAD
  fi

  wasm-pack build --release --target web \
    --out-dir "$root/web/vendor/$(basename "$crate")" \
    "$src/$crate"
}

build skyscrapers skyscrapers-generator skyscrapers-generator
build guchopa guchopa-generator crates/guchopa-wasm
build zebra-loop zebra-loop-generator crates/zebra-loop-wasm
