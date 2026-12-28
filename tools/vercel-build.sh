#!/usr/bin/env bash
# Vercel's build for the site (vercel.json runs it on every push). It is
# tools/check-site.sh, so a page that fails a check is never deployed, after
# one fix-up: Vercel clones only the last few commits and no remote, but
# build-site.py dates each page in the sitemap by its last commit. So fetch the
# whole history first, commits and folder listings only, not file contents
# (about two seconds), which gives the same sitemap as a full clone.
set -euo pipefail
cd "$(dirname "$0")/.."
if [ "$(git rev-parse --is-shallow-repository)" = "true" ]; then
  git remote get-url origin >/dev/null 2>&1 || git remote add origin https://github.com/maxxturing/maxxturing.github.io.git
  git config remote.origin.promisor true
  git config remote.origin.partialclonefilter blob:none
  git config extensions.partialClone origin
  git fetch --quiet --unshallow --filter=blob:none origin "${VERCEL_GIT_COMMIT_REF:-main}"
fi
bash tools/check-site.sh _site
