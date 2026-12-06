#!/usr/bin/env bash
# Builds the Skyscrapers generator WebAssembly (generate_puzzle, next_hint)
# that web/ runs in the browser, from the sugyan/skyscrapers commit pinned in
# the workspace Cargo.toml. daily-gen uses the same rev, so the browser and the
# daily puzzles share one generator and solver.
#
# Output: web/vendor/skyscrapers-generator, a wasm-pack package that
# web/package.json installs as a file: dependency. Run this before `npm ci` in
# web/, and again after changing the rev.
#
# Needs git, wasm-pack and the wasm32-unknown-unknown Rust target.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

rev="$(sed -nE 's/^skyscrapers-generator = \{.* rev = "([0-9a-f]{40})".*$/\1/p' "$root/Cargo.toml")"
if [[ -z "$rev" ]]; then
  echo "build-engine-wasm: no 40-character skyscrapers-generator rev in Cargo.toml" >&2
  exit 1
fi

# One checkout per rev under target/, which is gitignored and reused across
# runs. Fetching a single commit keeps the download small.
src="$root/target/skyscrapers/$rev"
if [[ "$(git -C "$src" rev-parse HEAD 2>/dev/null || true)" != "$rev" ]]; then
  rm -rf "$src"
  git init -q "$src"
  git -C "$src" fetch -q --depth 1 https://github.com/sugyan/skyscrapers "$rev"
  git -C "$src" -c advice.detachedHead=false checkout -q FETCH_HEAD
fi

wasm-pack build --release --target web \
  --out-dir "$root/web/vendor/skyscrapers-generator" \
  "$src/skyscrapers-generator"
