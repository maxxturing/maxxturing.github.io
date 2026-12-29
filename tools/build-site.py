#!/usr/bin/env python3
"""Stage the publishable site into _site/ and write its sitemap.

This replaces Jekyll. Jekyll never did anything here except emit sitemap.xml
and withhold a handful of source files from the output — every other file it
copied byte for byte — so those two jobs are all this has to reproduce. It also
stages a redirect page at each address the old Jekyll blog used (REDIRECTS).

What gets published is decided by `git ls-files` minus NOPUBLISH below, so only
committed files ever ship: a stray scratch file in the working tree cannot leak
into a deploy the way it would with a plain directory copy.

Usage:
    python3 tools/build-site.py            stage into _site/
    python3 tools/build-site.py --out DIR  stage somewhere else
"""

import importlib.util
import argparse
import hashlib
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Source files that must never reach the published site. These are the same
# paths Jekyll's `exclude:` held back, plus the build tooling itself.
NOPUBLISH = re.compile(
    r"""^(
          \.github/       # workflows
        | _partials/      # sources for the synced blocks, not pages
        | tools/          # this script and sync-partials.py
        | scripts/        # local media helpers
        | CLAUDE\.md$
        | TODO\.md$
        | README\.md$
        | Gemfile$
        | Gemfile\.lock$
        | _config\.yml$
        | \.htmlhintrc$
        | \.gitignore$
        | vercel\.json$      # Vercel's settings, the build step
        | middleware\.js$    # and the cookie middleware run on Vercel's
        | package\.json$     # servers; package*.json only list its one
        | package-lock\.json$  # dependency
    )""",
    re.VERBOSE,
)

# Pages worth listing for search engines. Only real pages: the PDFs (the CV,
# a degree transcript, a diploma, a brochure) and /meet-maxx/ (a full-screen
# Calendly frame) were listed once, as a like-for-like copy of what
# jekyll-sitemap emitted, and are left out now. Leaving a URL out of the
# sitemap does not hide it; anything linked from a page can still be found.
SITEMAP_SKIP = {"meet-maxx/index.html", "404.html"}

# Addresses from the old Jekyll site that Google still sent people to in
# December 2026, when every one of them was a 404. The posts are gone (they are
# not in this repo's history), so each address is staged as a tiny page that
# sends the visitor straight on, the way jekyll-redirect-from did. Google treats
# an instant meta refresh as a permanent redirect. A key is the served path,
# ending in "/", and is written as that folder's index.html. It must be a
# folder: Vercel (trailingSlash in vercel.json) sends /blog/x to /blog/x/, so
# a blog/x.html would never be reached. Until 29 December 2026 the posts were
# written that way, which GitHub Pages served at /blog/x, and the move to
# Vercel left them 404. These pages exist only in the staged site, never in
# the sitemap.
REDIRECTS = {
    "blog/": "/",
    "blog/welcome-to-the-blog/": "/",
    "blog/how-to-pick-your-founding-team/": "/",
    "blog/how-to-make-a-quick-landing-page/": "/",
    "blog/how-to-edit-your-github-hosted-jekyll-blog/": "/",
    "blog/team-activities/": "/",
    "blog/the-purchase-funnel/": "/",
    "blog/financial-modelling/": "/",
    "blog/what-is-SQL/": "/",
    "labs-of-the-future/": "/",
}

REDIRECT_PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="robots" content="noindex" />
<meta http-equiv="refresh" content="0; url={url}" />
<link rel="canonical" href="{url}" />
<style>html{{background:#120E0A;color:#FBEFE4;color-scheme:dark}}</style>
<title>Moved · Maxx Turing</title>
<script>location.replace("{url}");</script>
</head>
<body>
<p>This page has moved to <a href="{url}">{url}</a>.</p>
</body>
</html>
"""


def write_redirects(out, published, base):
    for old, new in REDIRECTS.items():
        if not old.endswith("/"):
            sys.exit(f"redirect {old!r} must end in / (see REDIRECTS)")
        rel = old + "index.html"
        # A redirect must never replace a real page.
        if rel in published:
            sys.exit(f"redirect {old!r} would overwrite the published {rel}")
        dst = out / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_text(REDIRECT_PAGE.format(url=base + new))
    return len(REDIRECTS)


def tracked_files():
    try:
        out = subprocess.run(
            ["git", "-C", str(ROOT), "ls-files", "-z"],
            capture_output=True, text=True, check=True,
        ).stdout
    except FileNotFoundError:
        sys.exit("git not found: build-site.py publishes what `git ls-files` lists, so it needs git")
    except subprocess.CalledProcessError as e:
        sys.exit(f"`git ls-files` failed in {ROOT}: {e.stderr.strip() or 'exit ' + str(e.returncode)}\n"
                 "build-site.py publishes only committed files, so it must run inside a git checkout")
    return [p for p in out.split("\0") if p]


def last_commit_iso(path):
    """Commit date of the file, so lastmod reflects real edits rather than
    whenever CI happened to check the tree out."""
    r = subprocess.run(
        ["git", "-C", str(ROOT), "log", "-1", "--format=%cI", "--", path],
        capture_output=True, text=True,
    )
    return r.stdout.strip() or None


def site_url():
    """One source of truth for the domain: the CNAME that GitHub Pages serves."""
    host = (ROOT / "CNAME").read_text().strip()
    return f"https://{host}"


def url_for(rel):
    """Map a repo path to its served URL path."""
    if rel == "index.html":
        return "/"
    if rel.endswith("/index.html"):
        return "/" + rel[: -len("index.html")]
    return "/" + rel


def build_sitemap(published, base):
    entries = []
    for rel in published:
        if rel.endswith("index.html") and rel not in SITEMAP_SKIP:
            entries.append((url_for(rel), last_commit_iso(rel)))
    # stable, and shallow paths first so the homepage leads
    entries.sort(key=lambda e: (e[0].count("/"), e[0]))

    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, mod in entries:
        lines.append("  <url>")
        lines.append(f"    <loc>{base}{loc}</loc>")
        if mod:
            lines.append(f"    <lastmod>{mod}</lastmod>")
        lines.append("  </url>")
    lines.append("</urlset>")
    return "\n".join(lines) + "\n", len(entries)


# The shared stylesheet and script are fetched by every page, and GitHub Pages
# lets browsers cache them for ten minutes, so just after a deploy a returning
# visitor could get new HTML with old CSS. The staged pages ask for them as
# site.css?v=<hash of its contents> instead: a new version is a new URL, and an
# unchanged file keeps its cached copy. Done here, not in the source, so there
# is nothing to keep in step by hand, and local previews are unaffected.
VERSIONED = ("site.css", "site.js")
ASSET_REF = re.compile(r'(?P<attr>(?:href|src)=")(?P<path>/?(?:%s))"'
                       % "|".join(re.escape(n) for n in VERSIONED))


def version_assets(out, published):
    missing = [n for n in VERSIONED if not (ROOT / n).is_file()]
    if missing:
        sys.exit(f"{', '.join(missing)} missing at the repo root: every page links it, "
                 "and build-site.py versions it (VERSIONED)")
    tags = {n: hashlib.sha256((ROOT / n).read_bytes()).hexdigest()[:10]
            for n in VERSIONED}
    count = 0
    for rel in published:
        if not rel.endswith(".html"):
            continue
        page = out / rel
        text = page.read_text()
        new, n = ASSET_REF.subn(
            lambda m: f'{m["attr"]}{m["path"]}?v={tags[m["path"].lstrip("/")]}"',
            text)
        if n:
            page.write_text(new)
            count += n
    return count


# A srcset names several files and each browser fetches only one, so a copy
# that never shipped is a broken photo on some screens and fine on the one you
# test with. Every file a staged page's srcset names must be in the artifact;
# tools/make-image-sizes.py makes them, and they ship only once committed.
SRCSET = re.compile(r'srcset="([^"]*)"')


def check_srcsets(out, published):
    missing = set()
    for rel in published:
        if not rel.endswith(".html"):
            continue
        page = out / rel
        for srcset in SRCSET.findall(page.read_text()):
            for cand in srcset.split(","):
                url = cand.strip().split()[0]
                if "://" in url:
                    continue
                target = (out / url.lstrip("/")) if url.startswith("/") else (page.parent / url)
                if not target.resolve().is_file():
                    missing.add(f"{rel}: {url}")
    # The timeline's thumbnails are named by its script, not by a srcset.
    tl = out / "timeline/index.html"
    if tl.is_file():
        spec = importlib.util.spec_from_file_location("sizes", ROOT / "tools/make-image-sizes.py")
        sizes = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(sizes)
        for name in sizes.timeline_thumbs(tl.read_text()):
            if not (out / f"assets/img/sizes/{name}-{sizes.THUMB_W}.jpg").is_file():
                missing.add(f"timeline/index.html (thumbnail): /assets/img/sizes/{name}-{sizes.THUMB_W}.jpg")
    if missing:
        sys.exit("srcset names files missing from the staged site "
                 "(run tools/make-image-sizes.py, then commit them):\n  "
                 + "\n  ".join(sorted(missing)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="_site")
    args = ap.parse_args()

    out = (ROOT / args.out).resolve()
    if out == ROOT:
        sys.exit("refusing to stage over the repo root")
    if out.exists():
        shutil.rmtree(out)

    published = [p for p in tracked_files() if not NOPUBLISH.match(p)]
    for rel in published:
        dst = out / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        try:
            shutil.copy2(ROOT / rel, dst)
        except FileNotFoundError:
            sys.exit(f"{rel} is tracked by git but missing from the working tree "
                     "(deleted without `git rm`, or not checked out)")

    # GitHub Pages drops the custom domain unless CNAME is in the artifact.
    if not (out / "CNAME").exists():
        sys.exit("CNAME missing from the staged site — the custom domain would break")

    n_ver = version_assets(out, published)
    check_srcsets(out, published)

    base = site_url()
    n_red = write_redirects(out, published, base)
    xml, n = build_sitemap(published, base)
    (out / "sitemap.xml").write_text(xml)

    held = len(tracked_files()) - len(published)
    try:                      # --out may point outside the repo
        shown = out.relative_to(ROOT)
    except ValueError:
        shown = out
    print(f"staged {len(published)} files into {shown}/ "
          f"({held} held back)")
    print(f"sitemap.xml: {n} urls, base {base}")
    print(f"versioned {n_ver} site.css/site.js references")
    print(f"redirect pages: {n_red}")


if __name__ == "__main__":
    main()
