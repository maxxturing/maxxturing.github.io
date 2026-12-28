# maxxturing.github.io

Personal site for Maxx Turing — hand-written static HTML, hosted on Vercel
(project `maxxturing-site`) at `maxxturing.com` since 28 December 2026. It was on
GitHub Pages before; Pages stays switched on in the repo settings, publishing
nothing new, so old `maxxturing.github.io` links still forward to the domain
(the `CNAME` file is what tells GitHub where to forward them).

There is no site generator. Every page is plain HTML with no front matter and no
template language; `tools/build-site.py` just copies the publishable files,
writes `sitemap.xml` and adds redirect pages for the old blog's addresses. On every push to `main`, Vercel runs it through
`tools/vercel-build.sh` (see `vercel.json`) and deploys the result; `middleware.js` renews the visitor ID cookie from the
server.

## Pages

| Address | File | What it is |
| --- | --- | --- |
| `/` | `index.html` | The home page |
| `/timeline/` | `timeline/index.html` | The timeline, with its own styles and script inside the page |
| `/cv/` | `cv/index.html` | The CV: `cv.pdf` in a frame |
| `/meet-maxx/` | `meet-maxx/index.html` | Booking a call: Calendly in a frame |
| `/fractional-coo/` | `fractional-coo/index.html` | Fractional COO work: services, case studies, references and prices |
| `/workshops/` | `workshops/index.html` | Workshops and event hosting, for schools, universities and event organisers |
| `/privacy/` | `privacy/index.html` | The privacy notice |
| any other address | `404.html` | Page not found |

## Local setup

No toolchain to install — the site is static HTML. To preview it:

```bash
python3 -m http.server 8000
```

Open http://127.0.0.1:8000/. Note that pretty URLs like `/timeline/` resolve
because the directories contain `index.html`, so they work here exactly as they
do in production.

To reproduce what actually gets published — the same thing CI builds:

```bash
python3 tools/build-site.py     # stages into _site/ (git-ignored)
```

It publishes the files `git ls-files` reports, minus the `NOPUBLISH` list at the
top of the script, so **only committed files are ever published** — an untracked
scratch file in your working tree cannot leak into a deploy. It also writes
`sitemap.xml`, taking the domain from `CNAME`, and a small redirect page for
each old Jekyll-blog address in its `REDIRECTS` list (`/blog/…`,
`/labs-of-the-future/`), which send visitors to the home page. Those pages exist
only in `_site/`, so a local preview of the repo root still shows them as 404s.

## Checks

`tools/check-site.sh` runs every check. Vercel runs it on every push to `main`
through `tools/vercel-build.sh` (a failure blocks the deploy), and
`.github/workflows/checks.yml` runs it on every pull request. Run it
yourself before pushing:

```bash
bash tools/check-site.sh   # partials, HTML lint, photo copies, build, artifact guards
```

It runs, in order:

```bash
python3 tools/sync-partials.py --check     # pages match _partials/
npx htmlhint@1.9.2 <every tracked .html>   # the pages outside _partials/
python3 tools/make-image-sizes.py --check  # every srcset copy exists
python3 tools/build-site.py --out _site    # stage the site
```

It then asserts that the built artifact contains `CNAME` (a
missing one silently drops the custom domain) and that no source file — `CLAUDE.md`,
`_partials/`, `tools/`, `scripts/` — reached the published site, and
`build-site.py` stops if a `srcset` names a smaller copy of a photo that isn't
committed.

## Shared blocks (`_partials/`)

Every page here (`index.html`, `timeline/index.html`, `cv/index.html`,
`meet-maxx/index.html`, `workshops/index.html`,
`fractional-coo/index.html`, `privacy/index.html` and `404.html`) is hand-written
static HTML served as-is. There is no
template language, so a page cannot `include` anything. Blocks that appear on
more than one page live in `_partials/` instead, and each page marks the region
it borrows:

```html
<!-- @partial:contact -->
...generated — edit _partials/contact.html, not this...
<!-- /@partial:contact -->
```

Current partials are `contact.html` (the contact section, on the two long pages)
and `analytics.html` (the GA4 tag, plus the Microsoft Clarity recorder, on every
page, so each ID has one home). Which pages get rewritten is the `TARGETS` list in the script; a page
without the markers is left alone either way.

Edit the file in `_partials/`, then rewrite the pages that borrow it:

```bash
python3 tools/sync-partials.py           # rewrite every marked region
python3 tools/sync-partials.py --check   # exit 1 if a region is stale
```

`_partials/` is in `NOPUBLISH`, so it never reaches the published site. CI fails
the deploy if a page has drifted from its partial; to catch it before you push,
wire the same check into a local pre-commit hook:

```bash
printf '#!/bin/sh\npython3 tools/sync-partials.py --check\n' > .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
```

## Troubleshooting

- **`stale (run tools/sync-partials.py)`** — a shared block was edited in a page
  instead of in `_partials/`. Fix the partial, then run the script to rewrite the
  pages.
- **Deploy failed on "Verify the artifact"** — either `CNAME` went missing (which
  would drop the custom domain) or a source file reached the output. Check
  `NOPUBLISH` in `tools/build-site.py`.
- **A new file didn't publish** — `build-site.py` ships only what `git ls-files`
  reports. Commit it.

## Tech notes

- **Build:** `tools/build-site.py` — a file copy plus `sitemap.xml` (and the
  redirect pages, added in December 2026). The site
  previously ran on Jekyll, which did only those two things here; it was dropped
  because it required a Ruby toolchain, and GitHub Pages built with a different
  Jekyll major version than a local `bundle exec` did.
- **Sitemap:** generated from the published files; `<lastmod>` is each file's git
  commit date, so it reflects real edits rather than checkout time.
- **Styles:** one hand-written `site.css` at the repo root, plus a `<style>`
  block in `timeline/index.html` for the timeline's own layout. No framework,
  no build step.
- **Scripts:** `site.js` at the repo root — beside `site.css` — holds what the
  pages share: the mobile menu, the contact form and the cookie settings
  dialog. The home page, the timeline, the privacy page and the 404 load it with
  `<script src="/site.js" defer></script>`. Everything page-specific stays in an
  inline `<script>` at the foot of each page. `cv/` and `meet-maxx/` are bare
  iframe wrappers and load neither. No jQuery, no bundler.
- **Photos:** capped at 2000px on the long edge (2600px for the hero) and lazy
  below the fold. Please resize before committing a camera original — the pages
  once shipped 70MB of them. The home page's photos also have smaller copies in
  `assets/img/sizes/`, made by `tools/make-image-sizes.py` from the pages'
  `srcset`s, so phones download less.

### What lives under `assets/`

`img/` (with the smaller copies in `img/sizes/`), `video/`, `docs/` and
`fonts/`: all four are referenced by the pages, and that is the whole of it,
with two deliberate exceptions.

**`avatar-256px.png` is used by the email signature, not by any page.** The
root-level avatar is hotlinked from Maxx's Gmail signature, so every
unreferenced-file scan will report it — and it must be kept, at that exact
URL. Emails already sent point at that path and cannot be updated, so it can
never be renamed or moved into `assets/`, however untidy the repo root looks.
The signature has since been replaced; the old emails have not.

The other exception is `assets/img/logo-maxxturing.svg`. No page loads it. It is the only vector copy
of the wordmark in the repo — every favicon and app icon is a rasterised
PNG/ICO — so it is kept as the source to regenerate those from. Don't delete it
as an unreferenced file. The old theme's `css/` (with its SCSS), `scripts/`
(jQuery, Modernizr, wow.js, instafeed) and `fonts/` (Font Awesome) are gone;
the site loads no icon font. Its two typefaces, Space Grotesk and JetBrains
Mono, are self-hosted in `assets/fonts/` and declared with `@font-face` at the
top of `site.css`, so no page contacts Google Fonts.

## Reference

- GitHub Pages with a custom workflow: https://docs.github.com/pages
