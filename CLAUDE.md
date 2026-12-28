# CLAUDE.md

Guidance for Claude Code when working in this repo.

## Project

Personal site for Maxx Turing — hand-written static HTML, custom domain
`maxxturing.com`, hosted on Vercel since 28 December 2026 (project
`maxxturing-site` in Maxx's own Hobby team `maxx-turings-projects`; it moved
from GitHub Pages so the site's own server can set the visitor ID cookie,
which Safari otherwise keeps only 7 days). There is no site generator:
`tools/build-site.py` copies the publishable files, writes `sitemap.xml` and
stages redirect pages for the old blog's addresses (its `REDIRECTS` list).
On every push to `main` Vercel runs `tools/vercel-build.sh` (`vercel.json`),
which fetches the git history Vercel's shallow clone lacks and then runs
`tools/check-site.sh`, so a failed check stops the deploy. The GitHub Pages
deploy (`.github/workflows/deploy.yml`) was removed the same day; Pages is
still switched on in the repo's settings, serving nothing new, only so that old
`maxxturing.github.io` links keep forwarding to `maxxturing.com`. `middleware.js` (with `package.json` for its
one dependency) runs on Vercel and renews the `mt_vid` cookie on every page;
the page script in `_partials/analytics.html` must therefore write that cookie
only when it is missing, or Safari's 7-day limit comes back. Vercel's files
are in `NOPUBLISH`. Almost everything lives in `index.html` (markup +
inline JS) and `site.css`. See `README.md` for local preview setup.

`bash tools/check-site.sh` runs every check that blocks a deploy (partials in
sync, htmlhint on every tracked page, the smaller photo copies, the build and
the artifact guards). Vercel runs it on pushes to `main` and `checks.yml`
on pull requests. Run it before pushing.

The timeline (`/timeline/`) is the exception: `timeline/index.html` is
self-contained, with its own inline `<style>` block and its own inline JS. The
entries live in a `DATA` array of objects (`d`/`y` date, `cat` array, `t` the
title shown, `sb` the one-line summary, `b` the expanded HTML, and `st` a short
title used only for the entry's URL slug, so changing it breaks shared links
unless the old slug is added to the `MOVED` map), and the categories live
in a `CATS` map above it. No icon font is loaded anywhere on the site: the
timeline's entry icons are Font Awesome Free SVG paths inlined in its `ICONS`
map (see Working notes below), and the remaining arrows are Unicode glyphs.

## Working notes

There is no to-do file. `TODO.md` was deleted on 29 November 2026 with nothing
left open; git history has its old versions. These are the notes from it that
are recorded nowhere else.

- **Photos.** Re-encode JPEGs with `ffmpeg -map_metadata -1 -q:v 5`: that drops
  EXIF and GPS but keeps the colour profile. Several photos are Adobe RGB or
  Display P3, and stripping the profile washes them out. The hero is served as
  `hero-portrait.webp` inside a `<picture>`. It was made with `cwebp` after
  converting to sRGB with `sips`, since `cwebp` drops the profile. The
  untouched JPEG is the fallback and the image in the JSON-LD.
- **Smaller copies of photos.** The home page's slideshows, gallery, case
  photos, kangaroo and safari prints, Projects cards and web design
  thumbnails, and the hero carry a `srcset`, so a phone
  downloads a copy sized for it rather than the original. The slideshows
  (`initRotator`) also display only the photo on show, the one fading out
  and the one due next; `site.css` sets the rest to `display:none`, which is
  what stops their `loading="lazy"` fetching every slide at once, so keep
  that rule. Together, scrolling to the end on a phone went from about 10 MB
  to about 4.4, and on a desktop to about 2.6. The copies live in
  `assets/img/sizes/` as `<name>-<width>.jpg`, and the pages are the only list
  of them: add a `srcset` and a `sizes` to an `<img>`, then run
  `python3 tools/make-image-sizes.py`, which makes whatever is missing, and
  commit the copies. `build-site.py` fails the deploy if a `srcset` names a
  file that isn't there. The `sizes` values come from measuring each group's
  width from 320 to 2560px, so re-measure if a layout changes. The lizard
  stays full size in both places, because the magnifier shows it at 4.6
  times.
- **Printing and no JavaScript.** Sections that fade in on scroll
  (`.reveal-up`) are hidden only under `html.js`, which an inline script in
  the `<head>` of the home page and the timeline sets, so without JavaScript
  they are simply there. A new page that uses `.reveal-up` needs that script
  too, or its sections stay visible but never fade. `site.css` ends with print
  rules (sections shown, the accordion open, the fixed nav printed once) and
  the timeline has its own (closed entries print their one-line summary).
- **Timeline icons.** To add one, take
  `@fortawesome/fontawesome-free@6.5.2/svgs/solid/<name>.svg` and add its
  `[viewBox width, path]` to `ICONS`.
- **Timeline clips.** An entry can hold a muted `<video>` with
  `preload="none"`, `controls` and `data-autoplay`: its poster waits for the
  entry to open, as the photos do, and the clip plays only while the entry is
  open and the reader hasn't asked for reduced motion. Keep `controls`, since
  that is the pause a looping clip needs, and give it a `th` (a still saved
  as a .jpg), because `thumbOf` only looks at `<img>`. Turn a GIF into an MP4
  first (`ffmpeg -i in.gif -c:v libx264 -crf 28 -pix_fmt yuv420p -movflags
  +faststart -an`, with even dimensions): the Founder Tribe GIF went from
  9.3 MB to 0.9. A tall figure can go first in its entry with `tl-side`: on
  screens 900px and wider it sits on the right from the top, the story
  running down its left; narrower, it shows after the first paragraph.
- **Timeline thumbnails and highlights.** A closed entry shows a small copy
  of its first `.jpg` photo (`thumbOf` in the page script), beside its title.
  Give an entry `th:'name'` to show another photo, or `th:''` for none.
  The photo need not appear in the entry: the two election entries and the
  photography one show their Instagram posts, and take their thumbnails from
  images of those posts kept in `assets/img/`. Entries that show only logos
  use a 4:3 copy of one on a light card (`tl-thumb-<name>.jpg`, 960x720). The copies are `assets/img/sizes/<name>-240.jpg`, made by
  `tools/make-image-sizes.py` (its `timeline_thumbs` follows the same rule),
  and `build-site.py` fails the deploy if one is missing. `hi:1` puts an
  entry in the Highlights filter (`?category=highlights`), a view of its own:
  it switches the categories off, and a category switches it off.
- **Timeline categories.** The *first* entry in an entry's `cat` array sets its
  accent colour (`CATS[cats[0]]`). The filter pills are built from `CATS`. The
  filter lives in the address as `?category=life,venture`, and old `?cat=` links
  are still read, then rewritten. If a link's filter would hide the entry its
  `#anchor` names, the entry wins and the filter drops.
- **Gallery.** It is built for exactly nine tiles; a tenth needs a decision
  about where it sits. Two values are kept in step by hand: `--hover` on `.gal`
  must equal `HOVER` in the page script, and `--d` on `.deal-print.p1`–`p4`
  must equal `SHOT_AT` + n × `BURST`.
- **Accessibility baseline.** axe-core (WCAG 2.2 A/AA) passed on the home page,
  the timeline and the 404 on 29 November, at desktop and phone width, and on
  the home page and timeline again on 11 December, after the home page's
  accordion got `aria-expanded` and hid its closed panels the way the
  timeline does, each slideshow got a pause button and thumbnails named after
  their photo, the Instagram embeds got titles, and reduced motion started
  turning off smooth scrolling, the wave and the scroll cue.
  `--muted2` (`#928270`) is the lowest grey that clears 4.5:1 on every panel
  shade, so don't darken it. The home page's `</main>` sits *after* the
  contact partial's end marker; inside the markers it makes
  `sync-partials.py --check` fail.

## Gotchas

Things that have already cost someone an hour. Roughly in the order you are
likely to hit them.

**`grep` in this environment is a ugrep wrapper.** It can exit **2 (error)**,
not 1 (no match), for invocations that mix `-r` with a file list, and complex
patterns can fail outright with `exceeds complexity limits`. So
`if ! grep -q "$x" files…` silently treats an error as "not found". This
produced a completely wrong unreferenced-file list once. For existence checks
across many files, read them in Python and use `in`, rather than trusting an
exit code.

**Scans must cover the repo root, not just `assets/`.** `avatar-256px.png`
lives at the top level, and an `assets/`-only sweep misses it. So do the
favicons, `cv.pdf` and the app icons — those *are* referenced, and must not be
swept up.

**`avatar-256px.png` at the repo root is the email-signature portrait.** No
page loads it, so every unreferenced-file scan reports it — and it is
load-bearing. Its URL is frozen: emails already sent point at that exact path
and can never be updated, so it cannot be renamed or tidied into `assets/` no
matter how odd it looks at the root. The signature itself has since been
replaced, which does not help — the old emails are still out there. Keep it,
keep its name. README says the same.

**...and must search only the *published* files.** The other half of the same
trap: this file and `README.md` name files such as `avatar-256px.png` and
`logo-maxxturing.svg` in prose. Search every tracked file and those files look
referenced. One sweep came back as 6.9 MB that way when the real answer was
50.7 MB. Build the haystack from `git ls-files` minus `NOPUBLISH`, the same
list `build-site.py` publishes, since only a published file can cause another
to be served.

**`build-site.py` publishes what `git ls-files` reports, minus `NOPUBLISH`.**
Two consequences: an uncommitted file will not ship no matter what is on disk
(and a build run against a tree with staged-but-missing files will fail on the
copy), and **any new root-level doc is published unless you add it to
`NOPUBLISH`** — that is how `CLAUDE.md` ended up live and indexed at
`/CLAUDE`. `tools/check-site.sh` has a guard that fails the build if a known
source file reaches the artifact; extend it alongside `NOPUBLISH`.

**`CNAME` must be inside the published artifact** or GitHub Pages drops the
custom domain. `tools/check-site.sh` and `build-site.py` both assert this. Do
not remove either: GitHub Pages no longer serves the site, but keeping them
means going back to it only needs `deploy.yml` restored from git history and
the DNS records changed back.

**Shared JavaScript lives in `/site.js` — don't put it back in the pages.**
The mobile-menu and contact-form handlers were once copy-pasted into both
`index.html` and `timeline/index.html`, with nothing keeping them in step
(`_partials/` covers markup only, and still does). They are now one copy in
`site.js` at the repo root, beside `site.css`, loaded with
`<script src="/site.js" defer></script>`. Two things about that tag: the path
is root-relative on purpose — `index.html` uses relative asset paths elsewhere,
but a relative one here would resolve to `/timeline/site.js` from the timeline
— and `defer` is what lets the file call `getElementById` at top level. Each
block returns early if its element is absent, so adding the file to `cv/` or
`meet-maxx/` stays harmless. Everything else in those pages' inline `<script>`
blocks is page-specific and belongs where it is.

**`site.css` and `site.js` are versioned at build time, not in the source.**
`build-site.py` rewrites their tags in every staged page to
`site.css?v=<content hash>`, so a deploy never serves new HTML with a cached
old stylesheet. Leave the tags in the pages bare — there is nothing to bump by
hand — and if another shared file needs the same, add it to `VERSIONED`.

**Do not add `width`/`height` to the images that lack them, with one
exception.** It looks like an easy win (106 of `index.html`'s 112 `<img>` carry
no intrinsic dimensions) and it would buy nothing. Each of the 106 sits in a
container that reserves its box first: `.sp-stage` is `aspect-ratio:3/2` with
the images `position:absolute;inset:0`, `.sp-thumb` is a fixed `height:52px`,
`.gal .duo` fills a grid cell whose rows are a fixed height worked out from the
gallery width, `.quote-ph` is a fixed 48px, the Projects cards' `.proj-shot` is
`aspect-ratio:16/10` and the web design thumbnails carry `aspect-ratio:16/10`
themselves, and the hero, the `.band` photo
and the reveal overlays (`.shot-print`, `.macro-glass`, the kangaroo tile's
`.deal-print`s) are all absolutely positioned: out of flow, so they cannot
shift anything. The exception is the interview photo in `.cred-photo`: on a
desktop that figure takes its height from the photo (up to its 560px
`max-height`), so the page grew 93px when it loaded until it got `width` and
`height` on 11 December 2026. To check, load the page with images blocked and
compare where the headings sit with a normal load; nothing should move.
`timeline/index.html` has dimensions on all 125 of its images (the thumbnail
template included).

**Collapsed timeline panels must stay `visibility:hidden`.** A `.tl-collapse`
at `grid-template-rows:0fr` is invisible but still in the accessibility tree,
with its links tab-focusable — keyboard users land on invisible targets inside
closed entries. The `visibility` rules and their transition delay are load-
bearing, not cosmetic.

**The timeline entry header is a real `<button>` inside its `<h3>`.** It is the
only thing that *closes* an entry, so selecting text, following a link or
paging a carousel inside an open entry never collapses it. A *closed* entry
also opens from a click anywhere on the card, unless the click finished a text
selection or landed on a link or control — keep that asymmetry. Keep `aria-expanded` in step via `setMenu`-style
single-path updates, keep the chevron `aria-hidden`, and keep `aria-controls`
pointing at a unique panel id. Same pattern for the burger: every state change
goes through one function so the class and the attribute cannot disagree.

**`.mobile-menu.open` is not inside the 880px media query but `.nav .burger`
is.** Widening past the breakpoint used to strand an open menu on screen with
no control left to close it. There is now a `matchMedia` listener handling it —
if you touch the breakpoint, keep them in agreement.

**No Ruby. No Jekyll.** Both are gone; `Gemfile`, `Gemfile.lock` and
`_config.yml` were deleted. Preview with `python3 -m http.server`. If you see
instructions mentioning `bundle exec`, they are stale.

**Confirm a deploy before you call it done or failed.** Deploys run on
Vercel, not in GitHub Actions: `vercel ls maxxturing-site --scope
maxx-turings-projects` shows each commit's deployment and whether it is
READY or ERROR, and `vercel inspect <url> --logs` shows the build's checks.
(The GitHub Pages deploys this replaced took two to four minutes.) Verify against the live URL
rather than assuming, and pass `--retry 2` and `--retry-all-errors` to `curl`
in any health poll — a single transient failure is not an outage, and curl
already prints `000` on failure, so a `|| echo 000` fallback doubles it into
`000000`.

**A 200 does not mean a link works.** `oxfordentrepreneurs.com` returns 200 and
is a parked squatter page (114 bytes, JS-redirecting to `/lander`). Several
dead links in this repo were not 404s either — they were domains on parking IPs
answering only on port 80, so an `https://` link hung until the browser gave up
rather than failing fast. Check what is *at* a URL, not just its status.
