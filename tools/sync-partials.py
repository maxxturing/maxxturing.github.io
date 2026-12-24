#!/usr/bin/env python3
"""Sync shared HTML blocks from _partials/ into the static pages.

index.html and timeline/index.html are hand-written static pages served as-is,
with no template language, so a page cannot include anything. This keeps the
shared blocks in one place anyway: each page marks the region it borrows, and
this script rewrites that region from the partial.

    <!-- @partial:contact -->
    ...generated, do not edit here...
    <!-- /@partial:contact -->

Usage:
    python3 tools/sync-partials.py           rewrite every marked region
    python3 tools/sync-partials.py --check   exit 1 if any region is stale

Both modes first check every page's markers, and change nothing if one opens
without closing, closes without opening, or names a partial that doesn't
exist: a region the script can't see would otherwise be skipped in silence.

Run it after editing anything in _partials/. --check is what you want in a
pre-commit hook.
"""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PARTIALS = ROOT / "_partials"

# Pages that may borrow partials. A page only changes if it carries the markers,
# so listing a page here that borrows nothing is harmless.
TARGETS = [
    "index.html",
    "timeline/index.html",
    "cv/index.html",
    "meet-maxx/index.html",
    "privacy/index.html",
    "workshops/index.html",
    "fractional-coo/index.html",
    "404.html",
]


def marked_region(name):
    return re.compile(
        r"(?P<indent>[ \t]*)<!-- @partial:%s -->\n"
        r".*?"
        r"[ \t]*<!-- /@partial:%s -->" % (re.escape(name), re.escape(name)),
        re.DOTALL,
    )


# The name is whatever stands before " -->", as in a partial's file name
# (contact.v2.html is the partial contact.v2), not just letters and hyphens.
MARKER = re.compile(r"<!-- (?P<close>/?)@partial:(?P<name>\S+?) -->")


def marker_problems(target, text, names):
    """Every opening marker needs its own closing one, in order, for a partial
    that exists. Anything else used to be skipped without a word: the region
    regex simply didn't match, so --check passed on a page that was never
    synced."""
    problems, open_name = [], None
    for m in MARKER.finditer(text):
        name, line = m["name"], text.count("\n", 0, m.start()) + 1
        if name not in names:
            problems.append(f"{target}:{line}: no partial called {name!r} in _partials/")
        elif not m["close"]:
            if open_name:
                problems.append(f"{target}:{line}: @partial:{name} opens before "
                                f"@partial:{open_name} is closed")
            open_name = name
        elif open_name != name:
            problems.append(f"{target}:{line}: /@partial:{name} closes a region that "
                            f"was never opened")
        else:
            open_name = None
    if open_name:
        problems.append(f"{target}: @partial:{open_name} is never closed "
                        f"(no <!-- /@partial:{open_name} --> after it)")
    return problems


def render(name, indent):
    body = (PARTIALS / f"{name}.html").read_text().rstrip("\n")
    lines = [(indent + line if line.strip() else line) for line in body.split("\n")]
    return (
        f"{indent}<!-- @partial:{name} -->\n"
        + "\n".join(lines)
        + f"\n{indent}<!-- /@partial:{name} -->"
    )


def sync(check):
    names = sorted(p.stem for p in PARTIALS.glob("*.html"))
    if not names:
        sys.exit(f"no partials found in {PARTIALS}")

    # Check every page's markers before touching any of them, in both modes.
    pages, problems = {}, []
    for target in TARGETS:
        path = ROOT / target
        if not path.is_file():
            problems.append(f"{target}: listed in TARGETS but missing")
            continue
        pages[target] = path.read_text()
        problems += marker_problems(target, pages[target], names)
    if problems:
        print("partial markers don't pair up:\n  " + "\n  ".join(problems), file=sys.stderr)
        return 1

    # Work out every page first, so a problem found in one page leaves all of
    # them untouched.
    updates = {}
    for target in TARGETS:
        original = pages[target]
        updated = original
        for name in names:
            updated, n = marked_region(name).subn(
                lambda m: render(name, m.group("indent")), updated
            )
            # Paired markers the region pattern still can't see (an opening
            # one with something after it on its line) would otherwise be
            # skipped in silence.
            want = len([m for m in MARKER.finditer(original)
                        if m["name"] == name and not m["close"]])
            if n != want:
                problems.append(f"{target}: {want} @partial:{name} region(s), but "
                                f"{n} matched; an opening marker must end its line")
        if updated != original:
            updates[target] = updated
    if problems:
        print("partial markers don't pair up:\n  " + "\n  ".join(problems), file=sys.stderr)
        return 1

    stale, written = [], []
    for target, updated in updates.items():
        if check:
            stale.append(target)
        else:
            (ROOT / target).write_text(updated)
            written.append(target)

    if check:
        if stale:
            print("stale (run tools/sync-partials.py): " + ", ".join(stale))
            return 1
        print(f"up to date: {', '.join(names)} across {len(TARGETS)} pages")
        return 0

    print(f"synced {', '.join(names)} -> " + (", ".join(written) if written else "no changes"))
    return 0


if __name__ == "__main__":
    args = sys.argv[1:]
    if args and args[0] not in ("--check",):
        sys.exit(__doc__)
    sys.exit(sync(check=bool(args)))
