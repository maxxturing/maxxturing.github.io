#!/usr/bin/env bash
# Checks that the build tools fail loudly and clearly, rather than passing in
# silence or stopping with a Python traceback. Each case runs against a
# throwaway copy of the pages, _partials/ and tools/, never the repo itself.
#
#   bash tools/test-tools.sh
#
# Set TMPDIR to put the throwaway copies somewhere else.
set -euo pipefail
cd "$(dirname "$0")/.."

tmp=$(mktemp -d "${TMPDIR:-/tmp}/test-tools.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
failures=0

# A fresh copy of what sync-partials.py and build-site.py read: the tracked
# pages, _partials/ and tools/, as they are in the working tree.
fresh() {
  rm -rf "$tmp/copy"; mkdir -p "$tmp/copy"
  git ls-files -z -- '*.html' 'tools/*' '_partials/*' | tar --null -T - -cf - | tar -xf - -C "$tmp/copy"
}

# edit FILE PYTHON: run a snippet with t = the file's text, write t back.
edit() {
  python3 -I - "$1" "$2" <<'PY'
import sys
p, code = sys.argv[1], sys.argv[2]
t = open(p, encoding="utf-8").read()
env = {"t": t}
exec(code, env)
assert env["t"] != t, "edit changed nothing"
open(p, "w", encoding="utf-8").write(env["t"])
PY
}

# expect NAME STATUS TEXT -- CMD...: CMD exits with STATUS (0, or "fail" for
# any non-zero), its output contains TEXT, and it never prints a traceback.
expect() {
  local name=$1 want=$2 text=$3; shift 4
  local out status=0
  out=$("$@" 2>&1) || status=$?
  local ok=1
  if [ "$want" = 0 ] && [ "$status" != 0 ]; then ok=0; fi
  if [ "$want" = fail ] && [ "$status" = 0 ]; then ok=0; fi
  case "$out" in *"$text"*) ;; *) ok=0 ;; esac
  case "$out" in *Traceback*) ok=0 ;; esac
  if [ $ok = 1 ]; then
    echo "ok   $name"
  else
    echo "FAIL $name (exit $status)"; printf '%s\n' "$out" | sed 's/^/     /'
    failures=$((failures + 1))
  fi
}

fresh
expect "sync --check passes on the pages as they are" 0 "up to date" -- \
  python3 "$tmp/copy/tools/sync-partials.py" --check

fresh
edit "$tmp/copy/timeline/index.html" 't = t.replace("<!-- /@partial:contact -->", "", 1)'
expect "a missing closing marker fails --check, naming the page" fail "timeline/index.html: @partial:contact is never closed" -- \
  python3 "$tmp/copy/tools/sync-partials.py" --check
before=$(cksum < "$tmp/copy/index.html")
expect "...and the writing mode refuses too" fail "never closed" -- \
  python3 "$tmp/copy/tools/sync-partials.py"
after=$(cksum < "$tmp/copy/index.html")
if [ "$before" = "$after" ]; then echo "ok   ...without touching the other pages"; else echo "FAIL the writing mode changed index.html"; failures=$((failures + 1)); fi

fresh
edit "$tmp/copy/index.html" 't = t.replace("<!-- @partial:analytics -->", "", 1)'
expect "a closing marker with no opening one fails" fail "index.html:" -- \
  python3 "$tmp/copy/tools/sync-partials.py" --check

fresh
edit "$tmp/copy/index.html" 't = t.replace("<!-- @partial:contact -->", "<!-- @partial:contact --> <!-- x -->", 1)'
expect "an opening marker that isn't alone on its line fails" fail "an opening marker must end its line" -- \
  python3 "$tmp/copy/tools/sync-partials.py" --check

fresh
edit "$tmp/copy/404.html" 't = t.replace("</body>", "<!-- @partial:nope -->\n<!-- /@partial:nope -->\n</body>", 1)'
expect "a marker for a partial that doesn't exist fails" fail "no partial called 'nope'" -- \
  python3 "$tmp/copy/tools/sync-partials.py" --check

fresh
# A partial whose name has a dot still syncs, as on main: copy contact, mark a
# region for it, and the writing mode fills it in, after which --check passes.
cp "$tmp/copy/_partials/contact.html" "$tmp/copy/_partials/contact.v2.html"
edit "$tmp/copy/404.html" 't = t.replace("</body>", "<!-- @partial:contact.v2 -->\n<!-- /@partial:contact.v2 -->\n</body>", 1)'
expect "a partial with a dot in its name syncs" 0 "synced" -- \
  python3 "$tmp/copy/tools/sync-partials.py"
expect "...and --check then passes" 0 "up to date" -- \
  python3 "$tmp/copy/tools/sync-partials.py" --check

fresh
rm "$tmp/copy/404.html"
expect "a page in TARGETS that's missing fails, naming it" fail "404.html: listed in TARGETS but missing" -- \
  python3 "$tmp/copy/tools/sync-partials.py" --check

fresh
# The copy has no .git; the ceiling stops git finding a repository above it.
expect "build-site outside a git checkout fails clearly" fail "must run inside a git checkout" -- \
  env GIT_CEILING_DIRECTORIES="$tmp" python3 "$tmp/copy/tools/build-site.py" --out "$tmp/out"

echo
if [ $failures = 0 ]; then echo "all tool checks passed"; else echo "$failures tool check(s) failed"; exit 1; fi
