#!/usr/bin/env bash
# Every check a deploy has to pass, in one place, so the deploy workflow and the
# pull-request workflow run exactly the same ones. Run it before pushing too:
#
#   bash tools/check-site.sh            stage into _site/ and check it
#   bash tools/check-site.sh ../out     stage somewhere else
#
# It stops at the first failure and says which check failed.
set -euo pipefail
cd "$(dirname "$0")/.."
out="${1:-_site}"

echo "== partials in sync"
python3 tools/sync-partials.py --check

echo "== HTML lint"
# Every tracked page: the .html files in git, less the _partials/ sources.
# Listing them here rather than by hand means a new page is linted from its
# first commit (the old hand-written list had to be kept in step). The
# redirect pages build-site.py generates are not tracked, so not linted.
# -r: never run htmlhint with no files, which would lint the whole folder.
git ls-files -z -- '*.html' ':!:_partials/*' | xargs -0 -r npx --yes htmlhint@1.9.2

echo "== smaller copies of photos"
python3 tools/make-image-sizes.py --check

echo "== stage site"
python3 tools/build-site.py --out "$out"

echo "== verify the artifact"
# Cheap guards against the two ways a deploy could quietly go wrong: losing
# the custom domain, or publishing a source file.
test -f "$out/CNAME" || { echo "::error::CNAME missing — custom domain would break"; exit 1; }
test -f "$out/sitemap.xml" || { echo "::error::sitemap.xml missing"; exit 1; }
test -f "$out/index.html" || { echo "::error::index.html missing"; exit 1; }
for leaked in CLAUDE.md TODO.md README.md _config.yml Gemfile tools scripts _partials .github vercel.json middleware.js package.json package-lock.json node_modules; do
  if [ -e "$out/$leaked" ]; then
    echo "::error::$leaked leaked into the published site"; exit 1
  fi
done
echo "artifact OK — $(find "$out" -type f | wc -l | tr -d ' ') files"
