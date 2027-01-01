#!/usr/bin/env bash
# Checks the puzzles that players' browsers made in free play, before other
# players get them (docs/design.md, section 3.4): daily-gen says which ones are
# due and rates them, and wrangler reads and writes them.
#
# Usage: scripts/check-free-puzzles.sh --remote    the site's database
#        scripts/check-free-puzzles.sh --local     the one of `wrangler dev`
#
# DAILY_GEN is the command that runs daily-gen, if it is built already. Prints
# neither the puzzles nor how many there are.
set -euo pipefail

case "${1-}" in
  --remote | --local) database="$1" ;;
  *)
    echo "usage: scripts/check-free-puzzles.sh --remote | --local" >&2
    exit 2
    ;;
esac

cd "$(dirname "${BASH_SOURCE[0]}")/.."
read -ra daily_gen <<< "${DAILY_GEN:-cargo run --quiet --locked -p daily-gen --}"
files="$(mktemp -d)"
trap 'rm -rf "$files"' EXIT

# Runs a query and keeps wrangler's answer in $files/answer.json. Shows it only if
# it is an error, since an answer holds puzzles.
execute() {
  npx wrangler d1 execute DB "$database" --json --command "$1" > "$files/answer.json" || {
    cat "$files/answer.json" >&2
    return 1
  }
}

query="$("${daily_gen[@]}" --free-query)"
execute "$query"
"${daily_gen[@]}" --free-check "$files/answer.json" "$files/outcome.sql"
if [[ -s "$files/outcome.sql" ]]; then
  execute "$(cat "$files/outcome.sql")"
fi
